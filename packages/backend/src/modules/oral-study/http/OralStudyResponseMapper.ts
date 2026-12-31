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
import { remainingOralQuestions } from '@inzpro/domain/modules/learning-content/oral-question-category'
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
import { toResolvedRichContentResponse } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'
import type { ContentAssetAddresses } from '~backend/runtime/storage/ContentAssetService.js'

import type { FavoriteQuestionItem, QuestionNoteItem } from '../domain/PersonalQuestion.js'
import type { QuestionDetails } from '../domain/QuestionDetails.js'
import type { QuizCheck, SessionQuiz } from '../domain/quiz/SessionQuiz.js'
import type { SessionNextStep } from '../domain/session/SessionNextStep.js'
import type {
  SessionQuestion,
  SessionQuestionResult,
  StudySession,
  StudySessionResultCounts,
} from '../domain/session/StudySession.js'
import type { FavoritesPreview, ReviewPreview, SessionPreview } from '../domain/SessionPreview.js'
import type { CategoryQuestion } from '../domain/StudyMaterial.js'

export const toSessionResponse = (session: StudySession): OralStudySessionDto => ({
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

export const toSessionQuestionResponse = (
  {
    question: { body, answer, expansion, note, selfAssessment, ...question },
    references,
  }: WithQuestionReferences<SessionQuestion>,
  addresses: ContentAssetAddresses,
): OralSessionQuestionDto => ({
  ...question,
  body: toResolvedRichContentResponse(body, addresses),
  answer: toResolvedRichContentResponse(answer, addresses),
  expansion: Option.getOrNull(
    Option.map(expansion, value => toResolvedRichContentResponse(value, addresses)),
  ),
  references: references.map(reference =>
    SharedResponseMapper.toQuestionReferenceResponse(reference, addresses),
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

export const toQuestionDetailsResponse = (
  {
    question: {
      body,
      answer,
      expansion,
      note,
      latestExamSession,
      learning: { lastSelfAssessment, reviewAvailableAt, ...learning },
      ...question
    },
    references,
  }: WithQuestionReferences<QuestionDetails>,
  addresses: ContentAssetAddresses,
): OralQuestionDetailsDto => ({
  ...question,
  latestExamSession: Option.getOrNull(latestExamSession),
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
  body: toResolvedRichContentResponse(body, addresses),
  answer: toResolvedRichContentResponse(answer, addresses),
  expansion: Option.getOrNull(
    Option.map(expansion, value => toResolvedRichContentResponse(value, addresses)),
  ),
  references: references.map(reference =>
    SharedResponseMapper.toQuestionReferenceResponse(reference, addresses),
  ),
  note: Option.match(note, {
    onNone: () => null,
    onSome: SharedQuestionNoteResponseMapper.toResponse,
  }),
})

export const toSessionSummaryResponse = ({
  session,
  result,
}: {
  session: StudySession
  result: StudySessionResultCounts
}): OralStudySessionSummary => ({ ...toSessionResponse(session), result })

export const toSessionQuestionResultResponse = ({
  selfAssessment,
  ...question
}: SessionQuestionResult): OralSessionQuestionResultDto => ({
  ...question,
  selfAssessment: Option.getOrNull(selfAssessment),
})

export const toSessionPreviewResponse = ({
  reportedInMyChamberQuestionCount,
  ...preview
}: SessionPreview): OralSessionPreviewDto => ({
  ...preview,
  groups: preview.groups.map(group => ({
    ...group,
    id: Option.getOrElse(group.id, () => remainingOralQuestions),
    name: Option.getOrNull(group.name),
  })),
  reportedInMyChamberQuestionCount: Option.getOrNull(reportedInMyChamberQuestionCount),
})

export const toSessionNextStepResponse = (step: SessionNextStep): OralSessionNextStepDto =>
  Match.value(step).pipe(
    Match.discriminatorsExhaustive('type')({
      [reviewNextStep]: ({ category, dueQuestionCount }): OralSessionNextStepDto => ({
        type: reviewNextStep,
        category: Option.getOrNull(category),
        dueQuestionCount,
      }),
      [continueStudyNextStep]: ({ session }): OralSessionNextStepDto => ({
        type: continueStudyNextStep,
        session: toSessionResponse(session),
      }),
      [startStudyNextStep]: ({ preview }): OralSessionNextStepDto => ({
        type: startStudyNextStep,
        preview: toSessionPreviewResponse(preview),
      }),
    }),
  )

export const toReviewPreviewResponse = (preview: ReviewPreview): OralReviewPreviewDto => ({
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

export const toQuizCheckResponse = (
  {
    position,
    format,
    prompt,
    options,
    explanation,
    answer,
    knowledgeCheckRevisionId,
    isWithdrawn,
  }: QuizCheck,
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
      explanation: toResolvedRichContentResponse(explanation, addresses),
      answeredAt: dateTimeUtcToUtcIsoDateTime(answeredAt),
    }),
  }),
})

export const revealedQuizCheckContents = (checks: ReadonlyArray<QuizCheck>) =>
  checks.flatMap(check => (Option.isSome(check.answer) ? [check.explanation] : []))

export const toSessionQuizResponse = ({
  id,
  sessionId,
  checkCount,
  answerableCount,
  answeredCount,
}: SessionQuiz): OralSessionQuizDto => ({
  id,
  sessionId,
  checkCount,
  answerableCount,
  answeredCount,
  isCompleted: answeredCount === answerableCount,
})

export const toCategoryQuestionResponse = (
  { body, ...question }: CategoryQuestion,
  addresses: ContentAssetAddresses,
): OralCategoryQuestionItemDto => ({
  ...question,
  body: toResolvedRichContentResponse(body, addresses),
})

export const toFavoriteQuestionResponse = (
  { body, ...item }: FavoriteQuestionItem,
  addresses: ContentAssetAddresses,
): OralFavoriteQuestionItemDto => ({
  ...item,
  body: toResolvedRichContentResponse(body, addresses),
})

export const toQuestionNoteResponse = (
  { body, note, ...item }: QuestionNoteItem,
  addresses: ContentAssetAddresses,
): OralQuestionNoteItemDto => ({
  ...item,
  body: toResolvedRichContentResponse(body, addresses),
  note: SharedQuestionNoteResponseMapper.toResponse(note),
})

export const toFavoritesPreviewResponse = ({
  category,
  settings,
  ...preview
}: FavoritesPreview): OralFavoritesPreviewDto => ({
  ...preview,
  category: Option.match(category, {
    onNone: () => null,
    onSome: ({ id, name }) => ({ id, name }),
  }),
  settings: Option.getOrNull(settings),
})
