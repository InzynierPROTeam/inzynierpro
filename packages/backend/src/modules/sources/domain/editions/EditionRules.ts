import {
  editorialConsolidationText,
  fullContentAvailability,
  metadataOnlyAvailability,
  pdfOnlyAvailability,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { Effect, Option } from 'effect'

import { SourceConflict } from '../SourceErrors.js'
import type { EditionDetails, SourceEdition } from '../SourceModel.js'

export type FileSettings = Pick<EditionDetails, 'availability' | 'pdfAssetId' | 'downloadable'>

export const requireConsistentFile = ({ availability, pdfAssetId, downloadable }: FileSettings) => {
  const hasPdf = Option.isSome(pdfAssetId)
  const downloadWithoutFile = downloadable && (availability === metadataOnlyAvailability || !hasPdf)

  return downloadWithoutFile || (availability === pdfOnlyAvailability && !hasPdf)
    ? Effect.fail(new SourceConflict())
    : Effect.void
}

export const requireStructure = (
  availability: EditionDetails['availability'],
  structured: boolean,
) =>
  availability === fullContentAvailability && !structured
    ? Effect.fail(new SourceConflict())
    : Effect.void

export const requireDraft = (edition: SourceEdition) =>
  Option.isSome(edition.publishedAt) ? Effect.fail(new SourceConflict()) : Effect.succeed(edition)

export type PublicationState = {
  readonly fromReview: boolean
  readonly builtFromEli: boolean
  readonly hasOpenWarning: boolean
  readonly structured: boolean
}

export const requirePublishable = (
  edition: Pick<SourceEdition, 'amendingProvisions' | 'textKind' | 'availability'>,
  { fromReview, builtFromEli, hasOpenWarning, structured }: PublicationState,
) => {
  const amended = edition.amendingProvisions.length > 0
  const consolidation = edition.textKind === editorialConsolidationText

  return builtFromEli !== fromReview || amended !== consolidation || hasOpenWarning
    ? Effect.fail(new SourceConflict())
    : requireStructure(edition.availability, structured)
}
