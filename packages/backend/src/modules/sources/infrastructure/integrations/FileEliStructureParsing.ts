import {
  officialConsolidatedText,
  type EditionTextKind,
} from '@inzpro/domain/modules/learning-content/document-edition'
import {
  allowsDocumentSectionChild,
  defaultDocumentSectionMarker,
  DocumentSectionAddress,
} from '@inzpro/domain/modules/learning-content/document-section-address'
import {
  inForceSection,
  repealedSection,
} from '@inzpro/domain/modules/learning-content/document-section-status'
import {
  type AnyRichContentNode,
  RichContent,
  plainText,
  richContentNode,
  richContentVersion,
} from '@inzpro/rich-content/rich-content'
import { DateTime, Option, Result, Schema } from 'effect'
import { JSDOM } from 'jsdom'

import { UnreadableEliDocument } from '../../domain/EliErrors.js'
import type { DocumentSection } from '../../domain/ReferenceDocumentModel.js'
import * as FileEliContentParsing from './FileEliContentParsing.js'

const structuralKinds = new Map([
  ['part', 'cz'],
  ['book', 'ks'],
  ['titl', 'tyt'],
  ['bran', 'dz'],
  ['chpt', 'rozdz'],
  ['schp', 'odd'],
])

const provisionKinds = new Map([
  ['arti', 'art'],
  ['para', 'par'],
  ['pass', 'ust'],
  ['pint', 'pkt'],
  ['lett', 'lit'],
  ['tirt', 'tir'],
  ['dtir', 'dtir'],
  ['tabl', 'tab'],
])

const enumeration = 'ul[data-template="xEnum"]'
const tiret = 'tir'
const listItem = ':scope > li'
const annexAddress = /^zal:[^/]+$/u
const article = 'art'
const paragraphKind = 'par'
const editorialNotes = '.gloss-link, .tooltip-text, .xHidden, #toc, script, style'

const variantNote =
  /W tym brzmieniu obowiązuje do wejścia w życie zmiany, o której mowa w odnośniku (\d+)\./u

const futureNote = /wejdzie w życie z dniem (\d+) ([a-ząćęłńóśźż]+) (\d{4}) r\./iu

export const polishMonths = [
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

const repeal = /^\(?uchylon(?:y|a|e)\)?\.?$/iu

const decodeAddress = Schema.decodeUnknownSync(DocumentSectionAddress)
const decodeContent = Schema.decodeUnknownSync(RichContent)

const isElement = (node: Node | undefined): node is Element =>
  node !== undefined && node.nodeType === node.ELEMENT_NODE

const unreadable = (reason: string) => Result.fail(new UnreadableEliDocument({ reason }))

const contentOf = (blocks: ReadonlyArray<AnyRichContentNode>) =>
  blocks.length === 0
    ? Option.none()
    : Option.some(
        decodeContent({
          version: richContentVersion,
          doc: { type: richContentNode.doc, content: blocks },
        }),
      )

export const unitsAndContent = (node: Element): ReadonlyArray<Element> =>
  node.matches('.unit, .cite-box, [data-template="xText"], ul, ol, table, p')
    ? [node]
    : Array.from(node.children).flatMap(unitsAndContent)

const textRun = (
  parent: Option.Option<DocumentSectionAddress>,
  ordinal: number,
  blocks: ReadonlyArray<AnyRichContentNode>,
): DocumentSection => ({
  address: decodeAddress(
    Option.match(parent, {
      onNone: () => `txt:${ordinal}`,
      onSome: address => `${address}/txt:${ordinal}`,
    }),
  ),
  parentAddress: parent,
  title: Option.none(),
  marker: Option.none(),
  status: inForceSection,
  content: contentOf(blocks),
})

const importTirets = (
  list: Element,
  parent: DocumentSectionAddress,
  kind: 'tir' | 'dtir',
  start: number,
): ReadonlyArray<DocumentSection> =>
  Array.from(list.querySelectorAll(listItem)).flatMap((item, index) => {
    const address = decodeAddress(`${parent}/${kind}:${start + index}`)
    const [marker, ...body] = Array.from(item.children)
    const elements = body.flatMap(unitsAndContent)
    const canNest = kind === tiret
    const nested = canNest ? elements.filter(element => element.matches(enumeration)) : []

    const blocks = elements
      .filter(element => !nested.includes(element))
      .flatMap(FileEliContentParsing.contentBlocks)

    let offset = 1

    return [
      {
        address,
        parentAddress: Option.some(parent),
        title: Option.none(),
        marker: Option.fromUndefinedOr(
          FileEliContentParsing.printedText(marker ?? null) || undefined,
        ),
        status: inForceSection,
        content: contentOf(blocks),
      },
      ...nested.flatMap(element => {
        const children = importTirets(element, address, 'dtir', offset)
        offset += element.querySelectorAll(listItem).length

        return children
      }),
    ]
  })

export const importUnit = (
  node: Element,
  parent: DocumentSectionAddress | null,
): Result.Result<ReadonlyArray<DocumentSection>, UnreadableEliDocument> => {
  const identity = node.getAttribute('data-id') ?? node.id.split('-').at(-1) ?? ''
  const [eliKind, ...designationParts] = identity.toLowerCase().split('_')
  const designation = designationParts.join('_')
  const division = structuralKinds.get(eliKind ?? '')
  const provision = provisionKinds.get(eliKind ?? '')
  const kind = division ?? provision

  if (kind === undefined || !node.classList.contains(`unit_${eliKind}`)) {
    return unreadable(`Unsupported ELI unit: ${identity}`)
  }

  const keepsParentAddress =
    parent !== null &&
    (division !== undefined ||
      annexAddress.test(parent) ||
      (kind !== article && kind !== paragraphKind))

  const address = decodeAddress(
    keepsParentAddress ? `${parent}/${kind}:${designation}` : `${kind}:${designation}`,
  )

  const heading = node.querySelector(':scope > h3')
  const title = heading?.querySelector('.pro-title-unit') ?? null
  const headingWithoutTitle = heading?.cloneNode(true)

  if (isElement(headingWithoutTitle)) {
    headingWithoutTitle.querySelectorAll('.pro-title-unit').forEach(element => element.remove())
  }

  const inner = node.querySelector(':scope > .unit-inner')
  const elements = inner === null ? [] : Array.from(inner.children).flatMap(unitsAndContent)

  const isTiretList = (element: Element) =>
    allowsDocumentSectionChild(address, tiret) && element.matches(enumeration)

  const hasChildren = elements.some(element => element.matches('.unit') || isTiretList(element))
  const children: Array<DocumentSection> = []
  const ownBlocks: Array<AnyRichContentNode> = []
  let pending: Array<AnyRichContentNode> = []
  let textOrdinal = 0
  let tiretOrdinal = 1

  const flushText = () => {
    if (pending.length === 0) {
      return
    }

    if (hasChildren) {
      children.push(textRun(Option.some(address), ++textOrdinal, pending))
    } else {
      ownBlocks.push(...pending)
    }

    pending = []
  }

  for (const element of elements) {
    if (element.matches('.unit')) {
      flushText()
      const nested = importUnit(element, address)

      if (Result.isFailure(nested)) {
        return Result.fail(nested.failure)
      }

      children.push(...nested.success)
    } else if (isTiretList(element)) {
      flushText()
      children.push(...importTirets(element, address, 'tir', tiretOrdinal))
      tiretOrdinal += element.querySelectorAll(listItem).length
    } else {
      pending.push(...FileEliContentParsing.contentBlocks(element))
    }
  }

  flushText()

  const content = contentOf(ownBlocks)

  const marker =
    heading?.querySelector('sup') === null || heading === null
      ? Option.fromUndefinedOr(
          FileEliContentParsing.printedText(
            isElement(headingWithoutTitle) ? headingWithoutTitle : null,
          ) || undefined,
        )
      : defaultDocumentSectionMarker(address)

  return Result.succeed([
    {
      address,
      parentAddress: Option.fromNullishOr(parent),
      title: Option.fromUndefinedOr(FileEliContentParsing.printedText(title) || undefined),
      marker,
      status:
        children.length === 0 &&
        repeal.test(Option.map(content, plainText).pipe(Option.getOrElse(() => '')))
          ? repealedSection
          : inForceSection,
      content,
    },
    ...children,
  ])
}

const importAnnex = (
  part: Element,
  ordinal: number,
): Result.Result<ReadonlyArray<DocumentSection>, UnreadableEliDocument> => {
  const address = decodeAddress(`zal:${ordinal}`)
  const title = FileEliContentParsing.printedText(part.querySelector('h2.part'))

  const elements = Array.from(part.querySelectorAll(':scope > .part > .block')).flatMap(
    unitsAndContent,
  )

  const units = Result.all(
    elements.filter(node => node.matches('.unit')).map(node => importUnit(node, address)),
  )

  if (Result.isFailure(units)) {
    return Result.fail(units.failure)
  }

  const blocks = elements
    .filter(node => !node.matches('.unit'))
    .flatMap(FileEliContentParsing.contentBlocks)

  const tableBlocks = blocks.filter(block => block.type === richContentNode.table)

  const annex: DocumentSection = {
    address,
    parentAddress: Option.none(),
    title: Option.fromUndefinedOr(title || undefined),
    marker: Option.none(),
    status: inForceSection,
    content: contentOf(blocks.filter(block => block.type !== richContentNode.table)),
  }

  return Result.succeed([
    annex,
    ...units.success.flat(),
    ...tableBlocks.map<DocumentSection>((table, index) => ({
      address: decodeAddress(`${address}/tab:${index + 1}`),
      parentAddress: Option.some(address),
      title: Option.none(),
      marker: Option.none(),
      status: inForceSection,
      content: contentOf([table]),
    })),
  ])
}

const unitNotes = (unit: Element) =>
  Array.from(unit.querySelectorAll('.gloss-link')).filter(note => note.closest('.unit') === unit)

const removeFutureVariants = (base: Element, stateDate: DateTime.Utc) => {
  const variants = new Map<string, Array<Element>>()

  for (const unit of base.querySelectorAll('.unit[id]')) {
    if (unit.closest('.cite-box') !== null) {
      continue
    }

    const siblings = variants.get(unit.id) ?? []
    siblings.push(unit)
    variants.set(unit.id, siblings)
  }

  for (const units of variants.values()) {
    if (units.length !== 2) {
      continue
    }

    const [existing, future] = units

    if (
      existing === undefined ||
      future === undefined ||
      existing.parentElement !== future.parentElement
    ) {
      continue
    }

    const noteNumber = unitNotes(existing)
      .map(note => variantNote.exec(FileEliContentParsing.printedText(note))?.[1])
      .find(Boolean)

    const note = unitNotes(future).find(
      link => FileEliContentParsing.printedText(link.querySelector('sup')) === `${noteNumber})`,
    )

    const match = futureNote.exec(FileEliContentParsing.printedText(note ?? null))

    if (match === null) {
      continue
    }

    const [, day, month, year] = match
    const monthNumber = polishMonths.indexOf(month ?? '') + 1

    if (monthNumber === 0 || day === undefined) {
      continue
    }

    const effectiveDate = DateTime.make(
      `${year}-${String(monthNumber).padStart(2, '0')}-${day.padStart(2, '0')}`,
    )

    if (Option.isSome(effectiveDate) && DateTime.isLessThan(stateDate, effectiveDate.value)) {
      future.remove()
    }
  }
}

export const importEliStructure = (
  html: string,
  textKind: EditionTextKind,
  stateDate: DateTime.Utc,
): Result.Result<ReadonlyArray<DocumentSection>, UnreadableEliDocument> => {
  const window = new JSDOM(html).window

  try {
    const body = window.document.body
    const parts = Array.from(body.querySelectorAll('.parts > section[id^="part_"]'))
    const consolidated = textKind === officialConsolidatedText

    const baseIndex = consolidated
      ? parts.findIndex(part =>
          /tekst jednolity/iu.test(
            FileEliContentParsing.printedText(part.querySelector('h2.part')),
          ),
        )
      : 0

    const base = parts[baseIndex] ?? (parts.length === 0 ? body : undefined)

    if (base === undefined) {
      return unreadable('ELI HTML does not identify the base text')
    }

    removeFutureVariants(base, stateDate)
    body.querySelectorAll(editorialNotes).forEach(note => note.remove())

    const blocks = Array.from(base.querySelectorAll(':scope > .part > .block'))

    const units: Array<DocumentSection> = []
    let pending: Array<AnyRichContentNode> = []
    let textOrdinal = 0

    const flushText = () => {
      if (pending.length > 0) {
        units.push(textRun(Option.none(), ++textOrdinal, pending))
        pending = []
      }
    }

    for (const element of (blocks.length > 0 ? blocks : [base]).flatMap(unitsAndContent)) {
      if (element.matches('.unit')) {
        flushText()
        const imported = importUnit(element, null)

        if (Result.isFailure(imported)) {
          return Result.fail(imported.failure)
        }

        units.push(...imported.success)
      } else {
        pending.push(...FileEliContentParsing.contentBlocks(element))
      }
    }

    flushText()

    if (units.length === 0 || !units.some(section => !section.address.startsWith('txt:'))) {
      return unreadable('ELI HTML does not contain any supported units')
    }

    const annexes = Result.all(
      parts.slice(baseIndex + 1).map((part, index) => importAnnex(part, index + 1)),
    )

    return Result.map(annexes, imported => [...units, ...imported.flat()])
  } finally {
    window.close()
  }
}
