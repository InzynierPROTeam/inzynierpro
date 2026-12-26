import type {
  EditionPayload,
  SaveUnitPayload,
  SourceDocumentPayload,
} from '@inzpro/api-contracts/modules/learning-content/requests'
import type {
  EliBuild as EliBuildResponse,
  SourceEdition as SourceEditionResponse,
} from '@inzpro/api-contracts/modules/learning-content/responses'
import {
  utcIsoDateTimeToDateTimeUtc,
  dateTimeUtcToUtcIsoDateTime,
} from '@inzpro/domain/common/date-time'
import { eliBuildSucceeded } from '@inzpro/domain/modules/learning-content/eli-build'
import { type Effect, Option } from 'effect'
import type { ContentAssetAddresses } from '~backend/runtime/storage/ContentAssetService.js'

import type * as GetEditionSectionsQuery from '../application/editions/GetEditionSectionsQuery.js'
import type { EliBuildProgress } from '../domain/EliBuildModel.js'
import type { SourceDocument, SourceEdition } from '../domain/SourceModel.js'
import * as SharedEliBuildResponseMapper from './SharedEliBuildResponseMapper.js'
import * as SharedSectionResponseMapper from './SharedSectionResponseMapper.js'

export const toDocumentDetails = (payload: typeof SourceDocumentPayload.Type) => ({
  ...payload,
  description: Option.fromNullishOr(payload.description),
  eliIdentifier: Option.fromNullishOr(payload.eliIdentifier),
})

export const toDocumentResponse = (document: SourceDocument) => ({
  ...document,
  description: Option.getOrNull(document.description),
  eliIdentifier: Option.getOrNull(document.eliIdentifier),
  currentEditionId: Option.getOrNull(document.currentEditionId),
})

export const toEditionDetails = (payload: typeof EditionPayload.Type) => ({
  ...payload,
  effectiveFrom: utcIsoDateTimeToDateTimeUtc(payload.effectiveFrom),
  pdfAssetId: Option.fromNullishOr(payload.pdfAssetId),
  baseText: Option.fromNullishOr(payload.baseText),
  stateDate: Option.map(Option.fromNullishOr(payload.stateDate), utcIsoDateTimeToDateTimeUtc),
})

export const toEditionSummary = (edition: SourceEdition) => ({
  id: edition.id,
  documentId: edition.documentId,
  label: edition.label,
  availability: edition.availability,
  publishedAt: Option.getOrNull(Option.map(edition.publishedAt, dateTimeUtcToUtcIsoDateTime)),
})

export const toEditionResponse = ({
  edition,
  pdf,
  reviewBuildId,
}: {
  readonly edition: SourceEdition
  readonly reviewBuildId: Option.Option<
    NonNullable<(typeof SourceEditionResponse.Type)['reviewBuildId']>
  >
  readonly pdf: Option.Option<NonNullable<(typeof SourceEditionResponse.Type)['pdf']>>
}) => ({
  reviewBuildId: Option.getOrNull(reviewBuildId),
  pdf: Option.getOrNull(pdf),
  ...edition,
  ...toEditionSummary(edition),
  effectiveFrom: dateTimeUtcToUtcIsoDateTime(edition.effectiveFrom),
  pdfAssetId: Option.getOrNull(edition.pdfAssetId),
  baseText: Option.getOrNull(edition.baseText),
  stateDate: Option.getOrNull(Option.map(edition.stateDate, dateTimeUtcToUtcIsoDateTime)),
})

export const toUnitEdit = (payload: typeof SaveUnitPayload.Type) => ({
  originalAddress: Option.fromNullishOr(payload.originalAddress),
  warning: Option.fromNullishOr(payload.warning),
  position: payload.position,
  unit: {
    address: payload.address,
    parentAddress: Option.fromNullishOr(payload.parentAddress),
    title: Option.fromNullishOr(payload.title),
    marker: Option.fromNullishOr(payload.marker),
    status: payload.status,
    content: Option.fromNullishOr(payload.content),
  },
})

export const toEditionTreeResponse = (
  tree: Effect.Success<ReturnType<typeof GetEditionSectionsQuery.execute>>,
  addresses: ContentAssetAddresses,
) => ({
  ...tree,
  sections: SharedSectionResponseMapper.toResponses(tree.sections, addresses),
  previousEditionId: Option.getOrNull(tree.previousEditionId),
  warnings: tree.warnings.map(SharedEliBuildResponseMapper.toEditionWarningResponse),
})

export const toEliBuildResponse = (build: EliBuildProgress): EliBuildResponse => {
  if (build.status !== eliBuildSucceeded) {
    return build
  }

  return {
    ...build,
    report: {
      unitCount: build.report.unitCount,
      changes: build.report.changes.map(SharedEliBuildResponseMapper.toChangeResponse),
      pdfArticleCount: Option.getOrNull(build.report.pdfArticleCount),
      comparison: Option.getOrNull(build.report.comparison),
      warnings: build.report.warnings
        .filter(warning => !warning.handled)
        .map(SharedEliBuildResponseMapper.toWarningResponse),
    },
  }
}
