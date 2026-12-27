import { readCitation } from '@inzpro/domain/modules/learning-content/eli-identifier'
import {
  byDateAmendmentMode,
  detailedKnowledge,
  generalKnowledge,
  type KnowledgeDepth,
  noAmendmentMode,
  noApplicabilityProblem,
  type SyllabusReadingProblem,
  unknownMarkingProblem,
  unreadableCitationProblem,
} from '@inzpro/domain/modules/learning-content/syllabus'
import { Option } from 'effect'

import * as SyllabusMappingPolicy from './SyllabusMappingPolicy.js'
import * as SyllabusPdfLines from './SyllabusPdfLines.js'
import type { PdfPage, ReadReference, ReadRow, ReadSyllabus } from './SyllabusReadingModel.js'

const itemStart = /^(\d+)\.\s+(.+)$/u
const permission = /^([1-6])\s?[).]\s*((?:Projektowani|Kierowani)[ae].*)$/u
const permissionMarking = /[–-]\s*([^\s–-]+?)\.?$/u
const permissionsStart = /^Wymagana znajomość/u
const amendedText = /ze zm\./u
const scopeNote = /\)\s*[–-]\s*(.+)$/u
const largestNumberingGap = 5
const statedDate = /aktualnych na dzień (\d{1,2}) (\p{Ll}+) (\d{4})/u

const months = [
  'stycznia',
  'lutego',
  'marca',
  'kwietnia',
  'maja',
  'czerwca',
  'lipca',
  'sierpnia',
  'września',
  'października',
  'listopada',
  'grudnia',
]

const depthByMarking = new Map<string, KnowledgeDepth>([
  ['S', detailedKnowledge],
  ['O', generalKnowledge],
])

type Item = {
  readonly number: number
  readonly header: Array<string>
  readonly permissions: Array<string>
}

const items = (lines: ReadonlyArray<string>) => {
  const found: Array<Item> = []
  let inHeader = false

  for (const line of lines) {
    const permitted = permission.test(line)
    const start = permitted ? null : itemStart.exec(line)
    const current = found.at(-1)
    const last = current?.number ?? 0
    const number = Number(start?.[1])

    if (number > last && number <= last + (last === 0 ? 1 : largestNumberingGap)) {
      found.push({ number, header: [start?.[2] ?? ''], permissions: [] })
      inHeader = true
    } else if (permitted) {
      current?.permissions.push(line)
      inHeader = false
    } else if (permissionsStart.test(line)) {
      inHeader = false
    } else if (inHeader) {
      current?.header.push(line)
    }
  }

  return found
}

const readPermissions = (lines: ReadonlyArray<string>) =>
  lines.flatMap(text => {
    const [, number, description = ''] = permission.exec(text) ?? []
    const line = SyllabusMappingPolicy.iarpLineNumbers.find(known => String(known) === number)
    const marking = permissionMarking.exec(description)?.[1] ?? ''

    return line === undefined
      ? []
      : [{ line, depth: Option.fromUndefinedOr(depthByMarking.get(marking)) }]
  })

const readItem = ({ header, permissions }: Item): ReadRow => {
  const text = SyllabusPdfLines.joinLines(header)
  const identifier = readCitation(text)
  const titleEnd = Option.isSome(identifier) ? text.lastIndexOf('(') : -1
  const read = readPermissions(permissions)

  const paths = read.flatMap(({ line, depth }) =>
    Option.isSome(depth) ? [{ codes: SyllabusMappingPolicy.iarpPaths(line), depth }] : [],
  )

  const reference: ReadReference = Option.match(identifier, {
    onNone: (): ReadReference => ({ kind: 'unread' }),
    onSome: value => ({
      kind: 'act',
      identifier: value,
      amendments: { mode: amendedText.test(text) ? byDateAmendmentMode : noAmendmentMode },
    }),
  })

  const problems: Array<SyllabusReadingProblem> = [
    ...(Option.isNone(identifier) ? [unreadableCitationProblem] : []),
    ...(read.length !== SyllabusMappingPolicy.iarpLineNumbers.length ||
    read.some(({ depth }) => Option.isNone(depth))
      ? [unknownMarkingProblem]
      : []),
    ...(paths.length === 0 ? [noApplicabilityProblem] : []),
  ]

  return {
    title: titleEnd > 0 ? text.slice(0, titleEnd).trim() : text,
    reference,
    paths,
    partialScope: Option.fromUndefinedOr(scopeNote.exec(text)?.[1]),
    problems,
  }
}

const stateDateOf = (text: string) => {
  const match = statedDate.exec(text)
  const month = months.indexOf(match?.[2] ?? '') + 1

  return match === null || month === 0
    ? Option.none<string>()
    : Option.some(`${match[3]}-${String(month).padStart(2, '0')}-${match[1]?.padStart(2, '0')}`)
}

export const parse = (pages: ReadonlyArray<PdfPage>): ReadSyllabus => {
  const lines = pages.flatMap(page =>
    SyllabusPdfLines.toLines(page.texts).map(line => SyllabusPdfLines.lineText(line.texts)),
  )

  return {
    stateDate: stateDateOf(lines.join(' ')),
    rows: items(lines).map(readItem),
  }
}
