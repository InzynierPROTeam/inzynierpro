import type {
  DocumentPackageCandidate as DocumentPackageCandidateDto,
  ReferenceDocument as ReferenceDocumentDto,
  ReferenceDocumentSummary as ReferenceDocumentSummaryDto,
} from '@inzpro/api-contracts/modules/learning-content/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Array as Arr, Option } from 'effect'

import type { DocumentPackageCandidate } from '../domain/DocumentPackageModel.js'
import type {
  PublishedReferenceDocument,
  ReferenceDocumentSummary,
} from '../domain/ReferenceDocumentModel.js'

export const toResponse = (
  document: PublishedReferenceDocument & {
    readonly files: ReadonlyArray<NonNullable<ReferenceDocumentDto['files']>[number]>
  },
): ReferenceDocumentDto => {
  const response: ReferenceDocumentDto = {
    id: document.id,
    code: document.code,
    kind: document.kind,
    abbreviation: document.abbreviation,
    title: document.title,
    description: Option.getOrNull(document.description),
    depth: Option.getOrNull(document.depth),
    partialScope: Option.getOrNull(document.partialScope),
    coveredUnits: document.coveredUnits,
    edition: {
      id: document.edition.id,
      label: document.edition.label,
      textKind: document.edition.textKind,
      effectiveFrom: dateTimeUtcToUtcIsoDateTime(document.edition.effectiveFrom),
      externalUrl: document.edition.externalUrl,
      availability: document.edition.availability,
      downloadable: document.edition.downloadable,
    },
  }

  return Arr.isReadonlyArrayNonEmpty(document.files)
    ? { ...response, files: document.files }
    : response
}

export const toSummaryResponse = (
  summary: ReferenceDocumentSummary,
): ReferenceDocumentSummaryDto => ({
  ...summary,
  depth: Option.getOrNull(summary.depth),
  partialScope: Option.getOrNull(summary.partialScope),
})

export const toPackageCandidateResponse = (
  candidate: DocumentPackageCandidate,
): DocumentPackageCandidateDto => ({
  ...candidate,
  pdf: Option.getOrNull(candidate.pdf),
})
