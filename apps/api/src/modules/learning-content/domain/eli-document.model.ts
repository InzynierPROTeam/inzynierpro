import type {
  DocumentPageCount,
  EditionTextKind,
} from '@inzpro/domain/modules/learning-content/document-edition'
import type { EliArticleCount } from '@inzpro/domain/modules/learning-content/eli-build'
import type { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import type { ReferenceDocumentKind } from '@inzpro/domain/modules/learning-content/reference-document'
import type { DateTime, Option } from 'effect'

import type { DocumentSection } from './reference-document.model.js'

export type EliRelation = {
  readonly id: EliIdentifier
  readonly date: Option.Option<DateTime.Utc>
}

export type EliMetadata = {
  readonly identifier: EliIdentifier
  readonly documentIdentifier: EliIdentifier
  readonly title: string
  readonly label: string
  readonly documentKind: ReferenceDocumentKind
  readonly textKind: EditionTextKind
  readonly effectiveFrom: DateTime.Utc
  readonly stateDate: DateTime.Utc
  readonly hasHtml: boolean
  readonly amendments: ReadonlyArray<EliRelation>
  readonly amendedActs: ReadonlyArray<EliRelation>
  readonly promulgatedAt: DateTime.Utc
}

export type EliPdfInspection = {
  readonly pageCount: DocumentPageCount
  readonly articleCount: Option.Option<EliArticleCount>
}

export type EliBaseText = EliMetadata & {
  readonly sections: ReadonlyArray<DocumentSection>
  readonly pdf: EliPdfInspection & { readonly body: Uint8Array }
}
