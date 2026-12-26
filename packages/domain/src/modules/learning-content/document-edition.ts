import { Schema } from 'effect'
import { Uuid } from '~domain/common/id.js'

export const DocumentEditionId = Uuid.pipe(Schema.brand('DocumentEditionId'))

export type DocumentEditionId = typeof DocumentEditionId.Type

export const officialConsolidatedText = 'official_consolidated'
export const editorialConsolidationText = 'editorial_consolidation'
export const originalText = 'original'

export const editionTextKindValues = [
  officialConsolidatedText,
  editorialConsolidationText,
  originalText,
] as const

export const EditionTextKind = Schema.Literals(editionTextKindValues)

export type EditionTextKind = typeof EditionTextKind.Type

export const fullContentAvailability = 'full_content'
export const pdfOnlyAvailability = 'pdf_only'
export const metadataOnlyAvailability = 'metadata_only'

export const contentAvailabilityValues = [
  fullContentAvailability,
  pdfOnlyAvailability,
  metadataOnlyAvailability,
] as const

export const ContentAvailability = Schema.Literals(contentAvailabilityValues)

export type ContentAvailability = typeof ContentAvailability.Type

export const DocumentPageNumber = Schema.Int.check(Schema.isGreaterThan(0)).pipe(
  Schema.brand('DocumentPageNumber'),
)

export type DocumentPageNumber = typeof DocumentPageNumber.Type

export const DocumentPageCount = Schema.Int.check(Schema.isGreaterThan(0)).pipe(
  Schema.brand('DocumentPageCount'),
)

export type DocumentPageCount = typeof DocumentPageCount.Type

export const noPreviousEditionRefusal = 'no_previous_edition'
export const relocationSourceMissingRefusal = 'source_missing'
export const relocationTargetMissingRefusal = 'target_missing'

export const relocationRefusals = [
  noPreviousEditionRefusal,
  relocationSourceMissingRefusal,
  relocationTargetMissingRefusal,
] as const

export const RelocationRefusal = Schema.Literals(relocationRefusals)

export type RelocationRefusal = typeof RelocationRefusal.Type

export const recordedRelocationsUse = 'relocations'
export const referenceChecksUse = 'reference_checks'

export const editionUses = [recordedRelocationsUse, referenceChecksUse] as const

export const EditionUse = Schema.Literals(editionUses)

export type EditionUse = typeof EditionUse.Type
