import type {
  OralReviewPreview as OralReviewPreviewDto,
  OralSessionPreview as OralSessionPreviewDto,
} from '@inzpro/api-contracts/modules/oral-study/responses'
import type {
  OralCategoryQuestionItem as OralCategoryQuestionItemDto,
  OralFavoriteQuestionItem as OralFavoriteQuestionItemDto,
  OralFavoritesPreview as OralFavoritesPreviewDto,
  OralQuestionDetails as OralQuestionDetailsDto,
  OralQuestionNoteItem as OralQuestionNoteItemDto,
  OralQuizCheck as OralQuizCheckDto,
  OralSessionQuiz as OralSessionQuizDto,
  OralSessionNextStep as OralSessionNextStepDto,
  OralSessionQuestion as OralSessionQuestionDto,
  OralSessionQuestionResult as OralSessionQuestionResultDto,
  OralStudySession as OralStudySessionDto,
  OralStudySessionSummary,
} from '@inzpro/api-contracts/modules/oral-study/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import {
  continueStudyNextStep,
  reviewNextStep,
  startStudyNextStep,
} from '@inzpro/domain/modules/learning/study-session'
import { Match, Option } from 'effect'
import * as SharedResponseMapper from '~backend/modules/learning-content/http/SharedResponseMapper.js'
import type { WithQuestionReferences } from '~backend/modules/learning-content/public.js'
import * as SharedQuestionNoteResponseMapper from '~backend/modules/learning/http/SharedQuestionNoteResponseMapper.js'
import { answeredPercent, studySessionStatus } from '~backend/modules/learning/public.js'
import type { OralCategoryQuestion } from '~backend/modules/oral-study/domain/OralCategoryModel.js'
import type { OralFavoritesPreview } from '~backend/modules/oral-study/domain/OralFavoritesSessionModel.js'
import type {
  OralFavoriteQuestionItem,
  OralQuestionNoteItem,
} from '~backend/modules/oral-study/domain/OralPersonalQuestionModel.js'
import type { OralQuestionDetails } from '~backend/modules/oral-study/domain/OralQuestionDetailsModel.js'
import type { OralReviewPreview } from '~backend/modules/oral-study/domain/OralReviewSessionModel.js'
import type { OralSessionNextStep } from '~backend/modules/oral-study/domain/OralSessionNextStepModel.js'
import type { OralSessionPreview } from '~backend/modules/oral-study/domain/OralSessionPreviewRules.js'
import type {
  OralQuizCheck,
  OralSessionQuiz,
} from '~backend/modules/oral-study/domain/OralSessionQuizModel.js'
import type {
  OralSessionQuestion,
  OralSessionQuestionResult,
  OralSessionResultCounts,
  OralStudySession,
} from '~backend/modules/oral-study/domain/OralStudySessionModel.js'
import { toResolvedRichContentDto } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'
import type { ContentAssetAddresses } from '~backend/runtime/storage/ContentAssetService.js'

export const toOralStudySessionDto = (session: OralStudySession): OralStudySessionDto => ({
  id: session.id,
  kind: session.kind,
  category: Option.getOrNull(Option.all({ id: session.categoryId, name: session.categoryName })),
  status: studySessionStatus(session),
  progress: {
    total: session.questionCount,
    answered: session.answeredCount,
    skipped: session.skippedCount,
    percent: answeredPercent(session),
    currentQuestion: session.currentPosition,
  },
  createdAt: dateTimeUtcToUtcIsoDateTime(session.createdAt),
  endedAt: Option.match(session.endedAt, {
    onNone: () => null,
    onSome: dateTimeUtcToUtcIsoDateTime,
  }),
})

export const toOralSessionQuestionDto = (
  {
    question: { body, answer, note, selfAssessment, ...question },
    references,
  }: WithQuestionReferences<OralSessionQuestion>,
  addresses: ContentAssetAddresses,
): OralSessionQuestionDto => ({
  ...question,
  body: toResolvedRichContentDto(body, addresses),
  answer: toResolvedRichContentDto(answer, addresses),
  references: references.map(reference =>
    SharedResponseMapper.toQuestionReferenceDto(reference, addresses),
  ),
  note: Option.match(note, {
    onNone: () => null,
    onSome: SharedQuestionNoteResponseMapper.toResponse,
  }),
  selfAssessment: Option.match(selfAssessment, {
    onNone: () => null,
    onSome: ({ value, assessedAt }) => ({
      value,
      assessedAt: dateTimeUtcToUtcIsoDateTime(assessedAt),
    }),
  }),
})

export const toOralQuestionDetailsDto = (
  {
    question: {
      body,
      answer,
      note,
      learning: { lastSelfAssessment, reviewAvailableAt, ...learning },
      ...question
    },
    references,
  }: WithQuestionReferences<OralQuestionDetails>,
  addresses: ContentAssetAddresses,
): OralQuestionDetailsDto => ({
  ...question,
  learning: {
    ...learning,
    lastSelfAssessment: Option.getOrNull(
      Option.map(lastSelfAssessment, attempt => ({
        ...attempt,
        answeredAt: dateTimeUtcToUtcIsoDateTime(attempt.answeredAt),
      })),
    ),
    reviewAvailableAt: Option.getOrNull(Option.map(reviewAvailableAt, dateTimeUtcToUtcIsoDateTime)),
  },
  body: toResolvedRichContentDto(body, addresses),
  answer: toResolvedRichContentDto(answer, addresses),
  references: references.map(reference =>
    SharedResponseMapper.toQuestionReferenceDto(reference, addresses),
  ),
  note: Option.match(note, {
    onNone: () => null,
    onSome: SharedQuestionNoteResponseMapper.toResponse,
  }),
})

export const toOralStudySessionSummaryDto = ({
  session,
  result,
}: {
  session: OralStudySession
  result: OralSessionResultCounts
}): OralStudySessionSummary => ({ ...toOralStudySessionDto(session), result })

export const toOralSessionQuestionResultDto = ({
  selfAssessment,
  ...question
}: OralSessionQuestionResult): OralSessionQuestionResultDto => ({
  ...question,
  selfAssessment: Option.getOrNull(selfAssessment),
})

export const toOralSessionPreviewDto = ({
  reportedInMyChamberQuestionCount,
  ...preview
}: OralSessionPreview): OralSessionPreviewDto => ({
  ...preview,
  reportedInMyChamberQuestionCount: Option.getOrNull(reportedInMyChamberQuestionCount),
})

export const toOralSessionNextStepDto = (step: OralSessionNextStep): OralSessionNextStepDto =>
  Match.value(step).pipe(
    Match.discriminatorsExhaustive('type')({
      [reviewNextStep]: ({ category, dueQuestionCount }): OralSessionNextStepDto => ({
        type: reviewNextStep,
        category: Option.getOrNull(category),
        dueQuestionCount,
      }),
      [continueStudyNextStep]: ({ session }): OralSessionNextStepDto => ({
        type: continueStudyNextStep,
        session: toOralStudySessionDto(session),
      }),
      [startStudyNextStep]: ({ preview }): OralSessionNextStepDto => ({
        type: startStudyNextStep,
        preview: toOralSessionPreviewDto(preview),
      }),
    }),
  )

export const toOralReviewPreviewDto = (preview: OralReviewPreview): OralReviewPreviewDto => ({
  qualificationPathId: preview.qualificationPathId,
  questionScope: preview.questionScope,
  category: Option.match(preview.category, {
    onNone: () => null,
    onSome: ({ id, name }) => ({ id, name }),
  }),
  dueQuestionCount: preview.queue.dueCount,
  nextDueAt: Option.match(preview.queue.nextDueAt, {
    onNone: () => null,
    onSome: dateTimeUtcToUtcIsoDateTime,
  }),
  settings: Option.getOrNull(preview.settings),
  reportedInMyChamberQuestionCount: Option.getOrNull(preview.reportedInMyChamberQuestionCount),
})

export const toOralQuizCheckDto = (
  {
    position,
    format,
    prompt,
    options,
    explanation,
    answer,
    knowledgeCheckRevisionId,
    isWithdrawn,
  }: OralQuizCheck,
  addresses: ContentAssetAddresses,
): OralQuizCheckDto => ({
  position,
  format,
  prompt,
  options: options.map(({ id, text }) => ({ id, text })),
  isWithdrawn,
  result: Option.match(answer, {
    onNone: () => null,
    onSome: ({ isCorrect, selectedOptionIds, answeredAt }) => ({
      knowledgeCheckRevisionId,
      isCorrect,
      selectedOptionIds,
      correctOptionIds: options.filter(option => option.isCorrect).map(option => option.id),
      explanation: toResolvedRichContentDto(explanation, addresses),
      answeredAt: dateTimeUtcToUtcIsoDateTime(answeredAt),
    }),
  }),
})

export const revealedQuizCheckContents = (checks: ReadonlyArray<OralQuizCheck>) =>
  checks.flatMap(check => (Option.isSome(check.answer) ? [check.explanation] : []))

export const toOralSessionQuizDto = ({
  id,
  sessionId,
  checkCount,
  answerableCount,
  answeredCount,
  earnedXp,
}: OralSessionQuiz): OralSessionQuizDto => ({
  id,
  sessionId,
  checkCount,
  answerableCount,
  answeredCount,
  isCompleted: answeredCount === answerableCount,
  earnedXp,
})

export const toOralCategoryQuestionItemDto = (
  { body, ...question }: OralCategoryQuestion,
  addresses: ContentAssetAddresses,
): OralCategoryQuestionItemDto => ({ ...question, body: toResolvedRichContentDto(body, addresses) })

export const toOralFavoriteQuestionItemDto = (
  { body, ...item }: OralFavoriteQuestionItem,
  addresses: ContentAssetAddresses,
): OralFavoriteQuestionItemDto => ({ ...item, body: toResolvedRichContentDto(body, addresses) })

export const toOralQuestionNoteItemDto = (
  { body, note, ...item }: OralQuestionNoteItem,
  addresses: ContentAssetAddresses,
): OralQuestionNoteItemDto => ({
  ...item,
  body: toResolvedRichContentDto(body, addresses),
  note: SharedQuestionNoteResponseMapper.toResponse(note),
})

export const toOralFavoritesPreviewDto = ({
  category,
  settings,
  ...preview
}: OralFavoritesPreview): OralFavoritesPreviewDto => ({
  ...preview,
  category: Option.match(category, {
    onNone: () => null,
    onSome: ({ id, name }) => ({ id, name }),
  }),
  settings: Option.getOrNull(settings),
})
