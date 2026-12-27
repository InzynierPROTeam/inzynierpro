import { readCitation } from '@inzpro/domain/modules/learning-content/eli-identifier'
import {
  listedAmendmentMode,
  noAmendmentMode,
  noApplicabilityProblem,
  standardsSyllabus,
  type SyllabusKind,
  type SyllabusReadingProblem,
  unknownMarkingProblem,
  unreadableAmendmentProblem,
  unreadableCitationProblem,
} from '@inzpro/domain/modules/learning-content/syllabus'
import { Option } from 'effect'

import * as SyllabusMappingPolicy from './SyllabusMappingPolicy.js'
import type { SyllabusAmendments } from './SyllabusModel.js'
import * as SyllabusPdfLines from './SyllabusPdfLines.js'
import type {
  PdfPage,
  PdfText,
  ReadReference,
  ReadRow,
  ReadSyllabus,
} from './SyllabusReadingModel.js'

const columnNames = ['Kb', 'ID', 'IM', 'IKl', 'IKz', 'IH', 'IW', 'IT', 'IS', 'IE'] as const

type ColumnName = (typeof columnNames)[number]

type Column = { readonly name: ColumnName; readonly center: number }

const footerHeight = 60
const columnNumbersGap = 3
const ordinalColumnEnd = 70
const titleColumnStart = 108
const matrixMargin = 14
const rowOverhang = 9
const headingCentreTolerance = 30

const actReferenceStart = /^(?:t\.?\s?j\.?\s*:|t\.\s?j\.|Dz\.\s?U\.|M\.\s?P\.)/iu
const amendmentsStart = /^Zmiany\s*:\s*/iu
const listedProvision = /^(.+?)\s+(?:art|par)\.\s?(\d+[a-z]*)$/iu
const standardDesignation = /^(?:PN|BN|N SEP|WT|WTWiORB|ZUAT)[- ]/u
const statedDate = /Stan prawny na (\d{2})\.(\d{2})\.(\d{4})/u

const center = (text: PdfText) => text.x + text.width / 2

const columnsOf = (lines: ReadonlyArray<SyllabusPdfLines.PdfLine>) => {
  for (const [index, line] of lines.entries()) {
    const columns = columnNames.flatMap(name => {
      const found = line.texts.find(text => text.text.trim() === name)

      return found === undefined ? [] : [{ name, center: center(found) }]
    })

    const numbers = lines[index + 1]

    if (columns.length === columnNames.length && numbers !== undefined) {
      return Option.some({ columns, top: numbers.y - columnNumbersGap })
    }
  }

  return Option.none()
}

const isOrdinal = (text: PdfText) => text.x < ordinalColumnEnd && /^\d+$/u.test(text.text.trim())

const isHeading = (line: SyllabusPdfLines.PdfLine, pageWidth: number) => {
  const text = SyllabusPdfLines.lineText(line.texts)
  const first = line.texts[0]
  const last = line.texts.at(-1)

  return (
    first !== undefined &&
    last !== undefined &&
    !/[\p{Ll}\d]/u.test(text) &&
    /\p{Lu}{3}/u.test(text) &&
    Math.abs((first.x + last.x + last.width) / 2 - pageWidth / 2) < headingCentreTolerance
  )
}

type Cells = {
  readonly designation: Array<string>
  readonly title: Array<string>
  readonly marks: Array<{ readonly column: ColumnName; readonly token: string }>
}

const emptyCells = (): Cells => ({ designation: [], title: [], marks: [] })

const nearestColumn = (columns: ReadonlyArray<Column>, text: PdfText) =>
  columns.toSorted(
    (first, second) =>
      Math.abs(first.center - center(text)) - Math.abs(second.center - center(text)),
  )[0]

const addLine = (cells: Cells, texts: ReadonlyArray<PdfText>, columns: ReadonlyArray<Column>) => {
  const matrixStart = (columns[0]?.center ?? 0) - matrixMargin
  const title: Array<PdfText> = []

  for (const text of texts) {
    if (text.x >= matrixStart) {
      const column = nearestColumn(columns, text)

      if (column !== undefined) {
        cells.marks.push(
          ...text.text
            .trim()
            .split(/\s+/u)
            .map(token => ({ column: column.name, token })),
        )
      }
    } else if (text.x >= titleColumnStart) {
      title.push(text)
    } else if (!isOrdinal(text)) {
      cells.designation.push(text.text.trim())
    }
  }

  if (title.length > 0) {
    cells.title.push(SyllabusPdfLines.lineText(title))
  }
}

const tableRows = (pages: ReadonlyArray<PdfPage>) => {
  const rows: Array<Cells> = []
  let current: Cells | undefined

  for (const page of pages) {
    const lines = SyllabusPdfLines.toLines(page.texts)
    const table = columnsOf(lines)

    if (Option.isNone(table)) {
      continue
    }

    const { columns, top } = table.value
    const body = lines.filter(line => line.y < top && line.y > footerHeight)

    const ordinals = body.flatMap(line => (line.texts.some(isOrdinal) ? [line.y] : []))
    const headings = body.filter(line => isHeading(line, page.width))

    const boundaries = [
      ...ordinals.map(y => ({ top: y + rowOverhang, startsRow: true })),
      ...headings.map(line => ({ top: line.y, startsRow: false })),
    ].toSorted((first, second) => second.top - first.top)

    let passed = 0

    for (const line of body) {
      for (
        let boundary = boundaries[passed];
        boundary !== undefined && line.y <= boundary.top;
        boundary = boundaries[passed]
      ) {
        current = boundary.startsRow ? emptyCells() : undefined

        if (current !== undefined) {
          rows.push(current)
        }

        passed += 1
      }

      if (current !== undefined && !headings.includes(line)) {
        addLine(current, line.texts, columns)
      }
    }
  }

  return rows
}

const readAmendments = (text: string) => {
  const listed = text
    .split(',')
    .map(part => part.trim())
    .filter(part => part !== '')

  const provisions = listed.flatMap(part => {
    const match = listedProvision.exec(part)
    const identifier = readCitation(match?.[1] ?? '')

    return Option.isSome(identifier) && match?.[2] !== undefined
      ? [{ identifier: identifier.value, article: match[2] }]
      : []
  })

  const [first, ...rest] = provisions

  const amendments: SyllabusAmendments =
    first === undefined
      ? { mode: noAmendmentMode }
      : { mode: listedAmendmentMode, provisions: [first, ...rest] }

  return { amendments, complete: provisions.length === listed.length }
}

const actReference = (cells: Cells) => {
  const referenceAt = cells.title.findIndex(line => actReferenceStart.test(line))
  const amendmentsAt = cells.title.findIndex(line => amendmentsStart.test(line))
  const titleEnd = referenceAt < 0 ? cells.title.length : referenceAt
  const referenceEnd = amendmentsAt < 0 ? cells.title.length : amendmentsAt
  const identifier = readCitation(cells.title.slice(titleEnd, referenceEnd).join(' '))

  const { amendments, complete } = readAmendments(
    cells.title.slice(referenceEnd).join(' ').replace(amendmentsStart, ''),
  )

  const reference: ReadReference = Option.match(identifier, {
    onNone: (): ReadReference => ({ kind: 'unread' }),
    onSome: value => ({ kind: 'act', identifier: value, amendments }),
  })

  const problems: Array<SyllabusReadingProblem> = [
    ...(Option.isNone(identifier) ? [unreadableCitationProblem] : []),
    ...(complete ? [] : [unreadableAmendmentProblem]),
  ]

  return { title: cells.title.slice(0, titleEnd), reference, problems }
}

const standardReference = (cells: Cells) => {
  const designationAt = cells.title.findIndex(
    (line, index) => index > 0 && standardDesignation.test(line),
  )

  const title = designationAt < 0 ? cells.title : cells.title.slice(0, designationAt)
  const catalogueNumber = cells.designation.find(text => /^\d+$/u.test(text))
  const issuer = cells.designation.find(text => !/^\d+$/u.test(text))
  const designation = cells.title[designationAt] ?? `${issuer ?? ''} ${catalogueNumber}`.trim()

  const reference: ReadReference =
    catalogueNumber === undefined
      ? { kind: 'unread' }
      : { kind: 'standard', catalogueNumber: Number(catalogueNumber), designation }

  const problems: Array<SyllabusReadingProblem> =
    catalogueNumber === undefined ? [unreadableCitationProblem] : []

  return { title, reference, problems }
}

const readRow = (cells: Cells, kind: SyllabusKind): ReadRow => {
  const { title, reference, problems } =
    kind === standardsSyllabus ? standardReference(cells) : actReference(cells)

  const marks = cells.marks.map(({ column, token }) => ({
    column,
    letter: SyllabusMappingPolicy.piibLetters.find(
      letter => letter.toLowerCase() === token.toLowerCase(),
    ),
  }))

  const paths = columnNames.flatMap(name =>
    SyllabusMappingPolicy.piibPaths(
      name,
      marks.flatMap(mark =>
        mark.column === name && mark.letter !== undefined ? [mark.letter] : [],
      ),
    ).map(codes => ({ codes, depth: Option.none() })),
  )

  return {
    title: SyllabusPdfLines.joinLines(title),
    reference,
    paths,
    partialScope: Option.none(),
    problems: [
      ...problems,
      ...(marks.some(mark => mark.letter === undefined) ? [unknownMarkingProblem] : []),
      ...(paths.length === 0 ? [noApplicabilityProblem] : []),
    ],
  }
}

const stateDateOf = (pages: ReadonlyArray<PdfPage>) => {
  for (const page of pages) {
    for (const { text } of page.texts) {
      const match = statedDate.exec(text)

      if (match !== null) {
        return Option.some(`${match[3]}-${match[2]}-${match[1]}`)
      }
    }
  }

  return Option.none<string>()
}

export const parse = (pages: ReadonlyArray<PdfPage>, kind: SyllabusKind): ReadSyllabus => ({
  stateDate: stateDateOf(pages),
  rows: tableRows(pages).map(cells => readRow(cells, kind)),
})
