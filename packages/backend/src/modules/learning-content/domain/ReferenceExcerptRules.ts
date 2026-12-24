import {
  type DocumentSectionAddress,
  enclosingUnitAddress,
  isCitableDocumentSection,
  isDocumentDivision,
} from '@inzpro/domain/modules/learning-content/document-section-address'
import { repealedSection } from '@inzpro/domain/modules/learning-content/document-section-status'
import {
  directBasisReference,
  excerptOmission,
  excerptUnit,
} from '@inzpro/domain/modules/learning-content/question-reference'
import {
  type AnyRichContentNode,
  plainText,
  richContentNode,
} from '@inzpro/rich-content/rich-content'
import { Option } from 'effect'
import { documentTree } from '~backend/modules/sources/public.js'
import type { DocumentSection } from '~backend/modules/sources/public.js'

import type {
  CitedQuestionReference,
  QuestionReference,
  ReferenceExcerpt,
  ReferenceExcerptItem,
} from './QuestionReferenceModel.js'

const shortEnumerationLength = 600

const hasTableOrImage = (node: AnyRichContentNode): boolean =>
  node.type === richContentNode.table ||
  node.type === richContentNode.image ||
  (node.content ?? []).some(hasTableOrImage)

const ancestorAddresses = (
  address: DocumentSectionAddress,
): ReadonlyArray<DocumentSectionAddress> =>
  Option.match(enclosingUnitAddress(address), {
    onNone: () => [],
    onSome: parent => [...ancestorAddresses(parent), parent],
  })

export const referenceExcerpt = (
  citedAddress: DocumentSectionAddress,
  siblingOrderedSections: ReadonlyArray<DocumentSection>,
): ReferenceExcerpt => {
  const sections = new Map(siblingOrderedSections.map(section => [section.address, section]))
  const { children, unitWithDescendants: withDescendants } = documentTree(siblingOrderedSections)
  const childrenOf = (section: DocumentSection) => children.get(section.address) ?? []

  const units = (
    unitSections: ReadonlyArray<DocumentSection>,
  ): ReadonlyArray<ReferenceExcerptItem> =>
    unitSections.map(section => ({ kind: excerptUnit, section }))

  const cited = sections.get(citedAddress)

  const ancestors = ancestorAddresses(citedAddress).flatMap(address =>
    Option.toArray(Option.fromNullishOr(sections.get(address))),
  )

  const parent = ancestors.at(-1)

  if (cited === undefined || parent === undefined || isDocumentDivision(citedAddress)) {
    return {
      items: cited === undefined ? [] : units(withDescendants(cited)),
      includesSiblings: false,
    }
  }

  const enumerated = childrenOf(parent).filter(section => isCitableDocumentSection(section.address))

  const enumeration = enumerated
    .flatMap(withDescendants)
    .filter(section => section.status !== repealedSection)
    .flatMap(section => Option.toArray(section.content))

  const includesSiblings =
    enumerated.length > 1 &&
    !enumeration.some(content => hasTableOrImage(content.doc)) &&
    enumeration.reduce((length, content) => length + plainText(content).length, 0) <=
      shortEnumerationLength

  const excerptOf = (
    section: DocumentSection,
    depth: number,
  ): ReadonlyArray<ReferenceExcerptItem> => {
    const next = ancestors[depth + 1] ?? cited
    const omission: ReferenceExcerptItem = { kind: excerptOmission, parentAddress: section.address }

    const included = childrenOf(section).map(child => {
      if (child === next) {
        return Option.some(
          next === cited ? units(withDescendants(cited)) : excerptOf(next, depth + 1),
        )
      }

      return !isCitableDocumentSection(child.address) || (section === parent && includesSiblings)
        ? Option.some(units(withDescendants(child)))
        : Option.none()
    })

    return [
      { kind: excerptUnit, section },
      ...included.flatMap((items, index) =>
        Option.getOrElse(items, () =>
          Option.isSome(included[index - 1] ?? Option.some([])) ? [omission] : [],
        ),
      ),
    ]
  }

  const [root] = ancestors

  return { items: root === undefined ? [] : excerptOf(root, 0), includesSiblings }
}

export const withExcerpt = ({
  siblingOrderedSections,
  ...reference
}: CitedQuestionReference): QuestionReference => ({
  ...reference,
  excerpt: Option.flatMap(reference.address, address =>
    reference.kind === directBasisReference && reference.isLinked
      ? Option.some(referenceExcerpt(address, siblingOrderedSections))
      : Option.none(),
  ),
})

export const questionReferenceContents = (references: ReadonlyArray<QuestionReference>) =>
  references.flatMap(reference =>
    Option.match(reference.excerpt, {
      onNone: () => [],
      onSome: ({ items }) =>
        items.flatMap(item =>
          item.kind === excerptUnit ? Option.toArray(item.section.content) : [],
        ),
    }),
  )
