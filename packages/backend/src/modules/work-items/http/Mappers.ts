import type { NoReferenceImpactPayload } from '@inzpro/api-contracts/modules/work-items/requests'
import type {
  AssessRecallPayload,
  ChangeWorkStatusPayload,
} from '@inzpro/api-contracts/modules/work-items/requests'
import type { WorkItem as WorkItemDto } from '@inzpro/api-contracts/modules/work-items/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Option, type Effect } from 'effect'
import type {
  readEditionReview,
  listEditionReviewChanges,
} from '~backend/modules/learning-content/application/EditionReviewQuery.js'
import type { EditorialPreview } from '~backend/modules/learning-content/application/EditorialReader.js'
import {
  toEliAmendmentChangeDto,
  toEditionWarningDto,
} from '~backend/modules/learning-content/http/Mappers.js'
import { toDocumentSectionDto } from '~backend/modules/learning-content/public.js'
import { toResolvedRichContentDto } from '~backend/modules/learning-content/public.js'
import type { ContentAssetAddresses } from '~backend/runtime/storage/ContentAssetService.js'

import type { getReferenceCheck } from '../application/ReferenceCheckQuery.js'
import type {
  WorkRedaction,
  WorkTarget,
  WorkHistoryEntry,
  WorkSourceDetails,
} from '../application/WorkReader.js'
import type { Item } from '../domain/WorkItemModel.js'

export const toWorkItemDto = (item: Item): WorkItemDto => ({
  ...item,
  title: Option.getOrNull(item.title),
  assigneeName: Option.getOrNull(item.assigneeName),
  assigneeId: Option.getOrNull(item.assigneeId),
  previousId: Option.getOrNull(item.previousId),
  resolvingRevisionId: Option.getOrNull(item.resolvingRevisionId),
  mergedInto: Option.getOrNull(item.mergedInto),
  createdAt: dateTimeUtcToUtcIsoDateTime(item.createdAt),
  updatedAt: dateTimeUtcToUtcIsoDateTime(item.updatedAt),
})

type WithPreview = { preview: Option.Option<EditorialPreview> }

export const previewContents = ({ preview }: WithPreview) =>
  Option.toArray(preview).flatMap(({ oralBody, solution }) => [
    ...Option.toArray(oralBody),
    solution,
  ])

const toPreviewDto = (preview: EditorialPreview | null, addresses: ContentAssetAddresses) => ({
  questionText: preview?.questionText ?? null,
  answers: preview?.answers ?? [],
  oralBody:
    preview && Option.isSome(preview.oralBody)
      ? toResolvedRichContentDto(preview.oralBody.value, addresses)
      : null,
  solution: preview ? toResolvedRichContentDto(preview.solution, addresses) : null,
})

export const toWorkSourceDto = (
  { preview: revision, ...source }: WorkSourceDetails & WithPreview,
  addresses: ContentAssetAddresses,
) => {
  const preview = Option.getOrNull(revision)
  const revisionId = Option.getOrNull(source.revisionId)

  return {
    ...source,
    recalls: source.recalls.map(recall => ({
      ...recall,
      note: Option.getOrNull(recall.note),
      assessment: Option.getOrNull(recall.assessment),
      questionId: Option.getOrNull(recall.questionId),
    })),

    revisionId,
    path: Option.getOrNull(source.path),
    category: Option.getOrNull(source.category),
    comment: Option.getOrNull(source.comment),
    text: Option.getOrNull(source.text),
    pageUrl: Option.getOrNull(source.pageUrl),
    clientVersion: Option.getOrNull(source.clientVersion),
    location: Option.getOrNull(source.location),
    locationId: Option.getOrNull(source.locationId),
    examSession: Option.getOrNull(source.examSession),
    chamber: Option.getOrNull(source.chamber),
    examPart: Option.getOrNull(source.examPart),
    editorReply: Option.getOrNull(source.editorReply),

    examDate: Option.getOrNull(Option.map(source.examDate, dateTimeUtcToUtcIsoDateTime)),
    ...toPreviewDto(preview, addresses),
    current: preview?.current ?? null,

    questionId: preview?.questionId ?? null,
  }
}

export const toHistoryEntryDto = (event: WorkHistoryEntry) => ({
  ...event,
  actor: Option.getOrNull(event.actor),
  value: Option.getOrNull(event.value),
  sourceId: Option.getOrNull(event.sourceId),
  relatedId: Option.getOrNull(event.relatedId),
  assignee: Option.getOrNull(event.assignee),
  position: Option.getOrNull(event.position),

  createdAt: dateTimeUtcToUtcIsoDateTime(event.createdAt),
})

export const toWorkTargetDto = (
  { preview, ...target }: WorkTarget & WithPreview,
  addresses: ContentAssetAddresses,
) => {
  const current = Option.getOrNull(preview)

  return {
    ...target,
    ...toPreviewDto(current, addresses),
    revisionId: current?.revisionId ?? null,
  }
}

export const toWorkRedactionDto = (redaction: WorkRedaction) => ({
  ...redaction,
  expiresAt: dateTimeUtcToUtcIsoDateTime(redaction.expiresAt),
})

export const toEvaluation = (payload: AssessRecallPayload) => ({
  ...payload,
  questionId: Option.fromNullOr(payload.questionId),
})

export const toTransition = (payload: ChangeWorkStatusPayload) => ({
  ...payload,
  reply: Option.fromNullOr(payload.reply),
})

export const toEditionReviewDto = (
  review: Effect.Success<ReturnType<typeof readEditionReview>>,
) => ({
  ...review,
  addedCount: Option.getOrNull(review.addedCount),
  changedCount: Option.getOrNull(review.changedCount),
  removedCount: Option.getOrNull(review.removedCount),
  warnings: review.warnings.map(toEditionWarningDto),
})

type ReviewChange = Effect.Success<ReturnType<typeof listEditionReviewChanges>>['data'][number]

export const editionReviewContents = ({ before, after }: ReviewChange) => [
  ...Option.toArray(before.content),
  ...Option.toArray(after.content),
]

export const toEditionReviewChangeDto = (
  {
    before,
    after,
    beforePosition,
    afterPosition,
    buildIdentifier,
    instructions,
    manualInstructions,
  }: ReviewChange,
  addresses: ContentAssetAddresses,
) => ({
  before: toDocumentSectionDto(before, addresses),
  after: toDocumentSectionDto(after, addresses),
  beforePosition,
  afterPosition,
  buildIdentifier,
  instructions: instructions.map(toEliAmendmentChangeDto),
  manualInstructions,
})

type ReferenceCheckDetailsModel = Effect.Success<ReturnType<typeof getReferenceCheck>>

export const referenceCheckContents = (check: ReferenceCheckDetailsModel) =>
  check.fragments.flatMap(({ before, after }) =>
    [before, after].flatMap(section =>
      Option.toArray(Option.flatMap(section, unit => unit.content)),
    ),
  )

export const toReferenceCheckDto = (
  check: ReferenceCheckDetailsModel,
  addresses: ContentAssetAddresses,
) => ({
  ...check,
  verification: Option.getOrNull(check.verification),
  fragments: check.fragments.map(({ before, after, beforeAddress, afterAddress, decision }) => ({
    beforeAddress: Option.getOrNull(beforeAddress),
    afterAddress: Option.getOrNull(afterAddress),
    before: Option.getOrNull(Option.map(before, unit => toDocumentSectionDto(unit, addresses))),
    after: Option.getOrNull(Option.map(after, unit => toDocumentSectionDto(unit, addresses))),
    decision: Option.getOrNull(
      Option.map(decision, ({ itemId, reasoning }) => ({ itemId, reasoning })),
    ),
  })),
})

export const toFragmentVersionPair = (
  fragment: (typeof NoReferenceImpactPayload.Type)['fragment'],
) => ({
  beforeAddress: Option.fromNullishOr(fragment.beforeAddress),
  afterAddress: Option.fromNullishOr(fragment.afterAddress),
})
