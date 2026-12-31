import {
  type QuestionWorkItem as QuestionWorkItemDto,
  type RevisionReference as RevisionReferenceDto,
} from '@inzpro/api-contracts/modules/content-catalogue/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Option, Schema } from 'effect'
import type {
  DraftReview,
  OralClassification,
  WrittenClassification,
} from '~backend/modules/learning-content/public.js'

import {
  type LinkedWorkItem,
  type RevisionReference,
  revisionSummaryFields,
  revisionVerificationFields,
} from '../domain/CatalogueModel.js'

const RevisionVerificationFields = Schema.Struct(revisionVerificationFields)

const RevisionSummaryFields = Schema.Struct(revisionSummaryFields)

export const toRevisionSummaryResponse = <RevisionId>(
  revision: typeof RevisionSummaryFields.Type & {
    readonly revisionId: RevisionId
  },
) => ({
  revisionId: revision.revisionId,
  changeKind: Option.getOrNull(revision.changeKind),
  origin: revision.origin,
  authorName: Option.getOrNull(revision.authorName),
  createdAt: dateTimeUtcToUtcIsoDateTime(revision.createdAt),
  publishedAt: Option.getOrNull(Option.map(revision.publishedAt, dateTimeUtcToUtcIsoDateTime)),
  withdrawnAt: Option.getOrNull(Option.map(revision.withdrawnAt, dateTimeUtcToUtcIsoDateTime)),
  isCurrent: revision.isCurrent,
})

export const toRevisionReferenceResponse = (
  reference: RevisionReference,
): RevisionReferenceDto => ({
  position: reference.position,
  document: {
    id: reference.documentId,
    abbreviation: reference.documentAbbreviation,
    title: reference.documentTitle,
  },
  address: Option.getOrNull(reference.address),
  page: Option.getOrNull(reference.page),
  kind: reference.kind,
  isCritical: reference.isCritical,
  currentEdition: Option.getOrNull(
    Option.all({
      id: reference.currentEditionId,
      label: reference.currentEditionLabel,
    }),
  ),
  verification: Option.getOrNull(
    Option.all({
      editionId: reference.verifiedEditionId,
      editionLabel: reference.verifiedEditionLabel,
      reasoning: reference.verificationReasoning,
    }),
  ),
})

export const toVerificationResponse = (
  revision: Pick<
    typeof RevisionVerificationFields.Type,
    'verifiedAt' | 'verifierName' | 'expertReasoning'
  >,
) =>
  Option.getOrNull(
    Option.map(revision.verifiedAt, verifiedAt => ({
      verifiedAt: dateTimeUtcToUtcIsoDateTime(verifiedAt),
      verifierName: Option.getOrNull(revision.verifierName),
      expertReasoning: Option.getOrNull(revision.expertReasoning),
    })),
  )

export const toWorkItemResponse = (item: LinkedWorkItem): QuestionWorkItemDto => ({
  ...item,
  title: Option.getOrNull(item.title),
  createdAt: dateTimeUtcToUtcIsoDateTime(item.createdAt),
})

export const toWrittenClassificationResponse = (classification: WrittenClassification) => ({
  ...classification,
  difficulty: Option.getOrNull(classification.difficulty),
})

export const toOralClassificationResponse = (classification: OralClassification) => ({
  ...toWrittenClassificationResponse(classification),
  drawing: Option.getOrNull(classification.drawing),
  calculation: Option.getOrNull(classification.calculation),
  experience: Option.getOrNull(classification.experience),
})

export const toDraftReviewResponse = (review: DraftReview) => ({
  ...review,
  clientId: Option.getOrNull(review.clientId),
  noChecksReason: Option.getOrNull(review.noChecksReason),
})
