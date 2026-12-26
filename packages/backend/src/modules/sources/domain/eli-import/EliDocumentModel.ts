import type { DocumentPageCount } from '@inzpro/domain/modules/learning-content/document-edition'
import type { EliArticleCount } from '@inzpro/domain/modules/learning-content/eli-build'
import type { Option } from 'effect'

import type { DocumentSection } from '../ReferenceDocumentModel.js'
import type { EliMetadata } from './EliPublication.js'

export type EliPdfInspection = {
  readonly pageCount: DocumentPageCount
  readonly articleCount: Option.Option<EliArticleCount>
}

export type EliBaseText = EliMetadata & {
  readonly sections: ReadonlyArray<DocumentSection>
  readonly pdf: EliPdfInspection & { readonly body: Uint8Array }
}
