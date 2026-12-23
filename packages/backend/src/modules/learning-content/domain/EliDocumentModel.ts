import type { DocumentPageCount } from '@inzpro/domain/modules/learning-content/document-edition'
import type { EliArticleCount } from '@inzpro/domain/modules/learning-content/eli-build'
import type { Option } from 'effect'
import type { EliMetadata } from '~backend/modules/sources/public.js'

import type { DocumentSection } from './ReferenceDocumentModel.js'

export type EliPdfInspection = {
  readonly pageCount: DocumentPageCount
  readonly articleCount: Option.Option<EliArticleCount>
}

export type EliBaseText = EliMetadata & {
  readonly sections: ReadonlyArray<DocumentSection>
  readonly pdf: EliPdfInspection & { readonly body: Uint8Array }
}
