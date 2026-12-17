import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import type { Option } from 'effect'

export type EditionPair = {
  readonly fromEditionId: DocumentEditionId
  readonly toEditionId: DocumentEditionId
}

export type FragmentVersionPair = {
  readonly beforeAddress: Option.Option<DocumentSectionAddress>
  readonly afterAddress: Option.Option<DocumentSectionAddress>
}
