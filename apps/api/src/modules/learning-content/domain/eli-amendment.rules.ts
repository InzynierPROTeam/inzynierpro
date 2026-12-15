import {
  DocumentSectionAddress,
  allowsDocumentSectionChild,
  documentSectionSegment,
  isDocumentDivision,
} from '@inzpro/domain/modules/learning-content/document-section-address'
import { repealedSection } from '@inzpro/domain/modules/learning-content/document-section-status'
import {
  plainText,
  richContentNode,
  RichContent,
  type AnyRichContentNode,
} from '@inzpro/rich-content/rich-content'
import { type DateTime, Option, Schema } from 'effect'

import type { DocumentSection } from './reference-document.model.js'

export const addUnit = 'add'
export const repealUnit = 'repeal'
export const replaceUnit = 'replace'
export const replaceWordsInUnit = 'words'

export type EliInstruction =
  | { readonly operation: typeof repealUnit; readonly address: DocumentSectionAddress }
  | {
      readonly operation: typeof replaceWordsInUnit
      readonly address: DocumentSectionAddress
      readonly before: string
      readonly after: string
    }
  | {
      readonly operation: typeof replaceUnit | typeof addUnit
      readonly address: DocumentSectionAddress
      readonly units: ReadonlyArray<DocumentSection>
      readonly after?: DocumentSectionAddress | undefined
    }

export type EliParsedInstruction = {
  readonly point: string
  readonly text: string
  readonly address: Option.Option<DocumentSectionAddress>
  readonly instruction?: EliInstruction
}

export type EliCommencement = {
  readonly point: string
  readonly date: Option.Option<DateTime.Utc>
}

export type EliAmendingArticle = {
  readonly article: string
  readonly targetConfirmed: boolean
  readonly commencements: ReadonlyArray<EliCommencement>
  readonly points: ReadonlyArray<EliParsedInstruction>
}

const replaceWords = (
  content: RichContent,
  before: string,
  after: string,
): RichContent | undefined => {
  if (plainText(content).split(before).length !== 2) {
    return undefined
  }

  let replaced = false

  const visit = (node: AnyRichContentNode): AnyRichContentNode => {
    if (node.type === richContentNode.text && node.text?.includes(before)) {
      replaced = true

      return Object.assign({}, node, { text: node.text.replace(before, () => after) })
    }

    return node.content === undefined
      ? node
      : Object.assign({}, node, { content: node.content.map(visit) })
  }

  const doc = visit(content.doc)

  return replaced
    ? Option.getOrUndefined(Schema.decodeUnknownOption(RichContent)({ ...content, doc }))
    : undefined
}

const isWithin = (
  sections: ReadonlyMap<DocumentSectionAddress, DocumentSection>,
  address: DocumentSectionAddress,
  root: DocumentSectionAddress,
): boolean => {
  for (let current: DocumentSectionAddress | undefined = address; current !== undefined;) {
    if (current === root) {
      return true
    }

    current = Option.getOrUndefined(sections.get(current)?.parentAddress ?? Option.none())
  }

  return false
}

const sectionOrder = (left: DocumentSectionAddress, right: DocumentSectionAddress) =>
  documentSectionSegment(left).designation.localeCompare(
    documentSectionSegment(right).designation,
    'pl',
    { numeric: true },
  )

export const applyEliInstruction = (
  sections: ReadonlyArray<DocumentSection>,
  instruction: EliInstruction,
): ReadonlyArray<DocumentSection> | undefined => {
  const { address } = instruction
  const byAddress = new Map(sections.map(section => [section.address, section]))
  const current = byAddress.get(address)

  if (instruction.operation === addUnit) {
    const [root] = instruction.units

    if (root?.address !== address || instruction.units.some(unit => byAddress.has(unit.address))) {
      return undefined
    }

    const anchor = instruction.after === undefined ? undefined : byAddress.get(instruction.after)

    if (instruction.after !== undefined && anchor === undefined) {
      return undefined
    }

    const parentAddress = anchor?.parentAddress ?? root.parentAddress
    const parent = Option.getOrUndefined(parentAddress)
    const kind = documentSectionSegment(address).kind

    if (
      parent !== undefined &&
      (!byAddress.has(parent) ||
        !(
          allowsDocumentSectionChild(parent, kind) ||
          (isDocumentDivision(parent) && !address.includes('/'))
        ))
    ) {
      return undefined
    }

    const siblings = sections.filter(
      section =>
        Option.getOrUndefined(section.parentAddress) === parent &&
        documentSectionSegment(section.address).kind === kind,
    )

    const successor =
      anchor === undefined
        ? siblings.find(section => sectionOrder(section.address, address) > 0)
        : undefined

    const predecessor =
      anchor ?? siblings.findLast(section => sectionOrder(section.address, address) < 0)

    if (parent === undefined && successor === undefined && predecessor === undefined) {
      return undefined
    }

    const index =
      successor === undefined
        ? 1 +
          sections.findLastIndex(section =>
            isWithin(byAddress, section.address, predecessor?.address ?? parent!),
          )
        : sections.indexOf(successor)

    return [
      ...sections.slice(0, index),
      { ...root, parentAddress },
      ...instruction.units.slice(1),
      ...sections.slice(index),
    ]
  }

  if (current === undefined || current.status === repealedSection) {
    return undefined
  }

  if (instruction.operation === replaceWordsInUnit) {
    const value = Option.flatMap(current.content, content =>
      Option.fromUndefinedOr(replaceWords(content, instruction.before, instruction.after)),
    )

    return Option.isNone(value)
      ? undefined
      : sections.map(section => (section === current ? { ...section, content: value } : section))
  }

  const remaining = sections.filter(section => !isWithin(byAddress, section.address, address))
  const index = sections.indexOf(current)

  if (instruction.operation === repealUnit) {
    return [
      ...remaining.slice(0, index),
      { ...current, status: repealedSection, content: Option.none() },
      ...remaining.slice(index),
    ]
  }

  const [root, ...descendants] = instruction.units

  if (root?.address !== address) {
    return undefined
  }

  return [
    ...remaining.slice(0, index),
    { ...root, parentAddress: current.parentAddress },
    ...descendants,
    ...remaining.slice(index),
  ]
}
