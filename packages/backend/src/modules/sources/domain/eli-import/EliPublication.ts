import { EditionTextKind } from '@inzpro/domain/modules/learning-content/document-edition'
import { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { ReferenceDocumentKind } from '@inzpro/domain/modules/learning-content/reference-document'
import { Schema } from 'effect'

export const EliRelation = Schema.Struct({
  id: EliIdentifier,
  date: Schema.Option(Schema.DateTimeUtc),
})

export type EliRelation = typeof EliRelation.Type

export const EliMetadata = Schema.Struct({
  identifier: EliIdentifier,
  documentIdentifier: EliIdentifier,
  title: Schema.NonEmptyString,
  label: Schema.NonEmptyString,
  documentKind: ReferenceDocumentKind,
  textKind: EditionTextKind,
  effectiveFrom: Schema.DateTimeUtc,
  stateDate: Schema.DateTimeUtc,
  hasHtml: Schema.Boolean,
  amendments: Schema.Array(EliRelation),
  amendedActs: Schema.Array(EliRelation),
  promulgatedAt: Schema.DateTimeUtc,
})

export type EliMetadata = typeof EliMetadata.Type

export const EliPdfReference = Schema.Struct({ name: Schema.String, category: Schema.String })

export type EliPdfReference = typeof EliPdfReference.Type

export const EliPublication = Schema.Struct({
  metadata: EliMetadata,
  pdf: Schema.Option(EliPdfReference),
})

export type EliPublication = typeof EliPublication.Type
