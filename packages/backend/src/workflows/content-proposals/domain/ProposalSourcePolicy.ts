import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { toMarkdown } from '@inzpro/rich-content/to-markdown'
import { Array as Arr, Option } from 'effect'
import { documentTree, type DocumentSection } from '~backend/modules/sources/public.js'
import type { FragmentVersionPair } from '~backend/modules/sources/public.js'

const isWithin = (unit: DocumentSectionAddress, address: DocumentSectionAddress) =>
  address === unit || address.startsWith(`${unit}/`)

export const touchesUnit = (
  changes: ReadonlyArray<FragmentVersionPair>,
  unit: DocumentSectionAddress,
) =>
  changes.some(({ beforeAddress, afterAddress }) =>
    [beforeAddress, afterAddress].some(
      Option.exists((address: DocumentSectionAddress) => isWithin(unit, address)),
    ),
  )

type Cited = {
  readonly documentId: ReferenceDocumentId
  readonly address: Option.Option<DocumentSectionAddress>
}

type Read = {
  readonly documentId: ReferenceDocumentId
  readonly address: DocumentSectionAddress
}

export const unreadReferences = (
  cited: ReadonlyArray<Cited>,
  read: ReadonlyArray<Read>,
): ReadonlyArray<DocumentSectionAddress> =>
  Arr.getSomes(
    cited.map(({ documentId, address }) =>
      Option.filter(
        address,
        unit =>
          !read.some(source => source.documentId === documentId && isWithin(source.address, unit)),
      ),
    ),
  )

export const unitMarkdown = (
  sections: ReadonlyArray<DocumentSection>,
  address: DocumentSectionAddress,
) =>
  Option.match(
    Arr.findFirst(sections, section => section.address === address),
    {
      onNone: () => '',
      onSome: root =>
        documentTree(sections)
          .unitWithDescendants(root)
          .map(section =>
            [
              Option.getOrElse(section.marker, () => ''),
              Option.getOrElse(section.title, () => ''),
              Option.match(section.content, { onNone: () => '', onSome: toMarkdown }),
            ]
              .filter(part => part !== '')
              .join(' '),
          )
          .join('\n\n'),
    },
  )
