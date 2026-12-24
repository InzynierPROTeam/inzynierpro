import type {
  QuestionNoteItem as QuestionNoteItemDto,
  QuestionNoteResult,
} from '@inzpro/api-contracts/modules/written-study/responses'
import type {
  FavoritesPreview,
  LatestStudySession,
  ReviewPreview,
  SessionNextStep as SessionNextStepDto,
  SessionQuestion as SessionQuestionDto,
  SessionQuestionResult as SessionQuestionResultDto,
  StudySession as StudySessionDto,
  StudySessionSummary,
  QuestionDetails as QuestionDetailsDto,
} from '@inzpro/api-contracts/modules/written-study/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import {
  continueStudyNextStep,
  reviewNextStep,
  startStudyNextStep,
} from '@inzpro/domain/modules/learning/study-session'
import { Match, Option } from 'effect'
import { toQuestionReferenceDto } from '~backend/modules/learning-content/http/SharedResponseMapper.js'
import type { WithQuestionReferences } from '~backend/modules/learning-content/public.js'
import type { LearningRewards } from '~backend/modules/learning-xp/public.js'
import * as SharedQuestionNoteResponseMapper from '~backend/modules/learning/http/SharedQuestionNoteResponseMapper.js'
import {
  answeredPercent,
  type QuestionNote,
  correctPercent,
  studySessionStatus,
} from '~backend/modules/learning/public.js'
import { toResolvedRichContentDto } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'
import type { ContentAssetAddresses } from '~backend/runtime/storage/ContentAssetService.js'

import type { QuestionNoteItem } from '../domain/PersonalQuestion.js'
import type { QuestionDetails } from '../domain/QuestionDetails.js'
import type { SessionNextStep } from '../domain/SessionNextStep.js'
import type {
  FavoritesPreview as FavoritesPreviewModel,
  ReviewPreview as ReviewPreviewModel,
} from '../domain/SessionPreview.js'
import type { SessionDocument } from '../domain/StudyMaterial.js'
import type {
  SessionQuestion,
  SessionQuestionResult,
  StudySession,
  StudySessionResultCounts,
} from '../domain/StudySession.js'

export const toSessionResponse = (session: StudySession): StudySessionDto => ({
  id: session.id,
  kind: session.kind,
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

const sessionDocument = (session: StudySession): Option.Option<SessionDocument> =>
  Option.all({
    id: session.documentId,
    abbreviation: session.documentAbbreviation,
    title: session.documentTitle,
  })

export const toLatestSessionResponse = (session: StudySession): Option.Option<LatestStudySession> =>
  Option.map(sessionDocument(session), document => ({ ...toSessionResponse(session), document }))

export const toSessionQuestionResponse = (
  {
    question: { explanation, explanationOpenedAt, noteOpenedAt, note, answer, ...question },
    references,
  }: WithQuestionReferences<SessionQuestion>,
  addresses: ContentAssetAddresses,
): SessionQuestionDto => ({
  ...question,
  explanation: toResolvedRichContentDto(explanation, addresses),
  references: references.map(reference => toQuestionReferenceDto(reference, addresses)),
  explanationOpenedAt: Option.match(explanationOpenedAt, {
    onNone: () => null,
    onSome: dateTimeUtcToUtcIsoDateTime,
  }),
  noteOpenedAt: Option.match(noteOpenedAt, {
    onNone: () => null,
    onSome: dateTimeUtcToUtcIsoDateTime,
  }),
  note: Option.match(note, {
    onNone: () => null,
    onSome: SharedQuestionNoteResponseMapper.toResponse,
  }),
  answer: Option.match(answer, {
    onNone: () => null,
    onSome: ({ answeredAt, ...submitted }) => ({
      ...submitted,
      answeredAt: dateTimeUtcToUtcIsoDateTime(answeredAt),
    }),
  }),
})

export const toQuestionDetailsResponse = (
  {
    question: {
      explanation,
      note,
      learning: { lastAnswer, reviewAvailableAt, ...learning },
      ...question
    },
    references,
  }: WithQuestionReferences<QuestionDetails>,
  addresses: ContentAssetAddresses,
): QuestionDetailsDto => ({
  ...question,
  learning: {
    ...learning,
    lastAnswer: Option.getOrNull(
      Option.map(lastAnswer, attempt => ({
        ...attempt,
        answeredAt: dateTimeUtcToUtcIsoDateTime(attempt.answeredAt),
      })),
    ),
    reviewAvailableAt: Option.getOrNull(Option.map(reviewAvailableAt, dateTimeUtcToUtcIsoDateTime)),
  },
  explanation: toResolvedRichContentDto(explanation, addresses),
  references: references.map(reference => toQuestionReferenceDto(reference, addresses)),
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
}): StudySessionSummary => ({
  ...toSessionResponse(session),
  document: Option.getOrNull(sessionDocument(session)),
  result: { ...result, correctPercent: correctPercent(result, session) },
})

export const toSessionQuestionResultResponse = ({
  answer,
  ...question
}: SessionQuestionResult): SessionQuestionResultDto => ({
  ...question,
  answer: Option.getOrNull(answer),
})

export const toReviewPreviewResponse = (preview: ReviewPreviewModel): ReviewPreview => ({
  qualificationPathId: preview.qualificationPathId,
  document: Option.getOrNull(preview.document),
  dueQuestionCount: preview.queue.dueCount,
  nextDueAt: Option.match(preview.queue.nextDueAt, {
    onNone: () => null,
    onSome: dateTimeUtcToUtcIsoDateTime,
  }),
  settings: Option.getOrNull(preview.settings),
})

export const toFavoritesPreviewResponse = ({
  document,
  settings,
  ...preview
}: FavoritesPreviewModel): FavoritesPreview => ({
  ...preview,
  document: Option.getOrNull(document),
  settings: Option.getOrNull(settings),
})

export const toSessionNextStepResponse = (
  step: SessionNextStep,
): Option.Option<SessionNextStepDto> =>
  Match.value(step).pipe(
    Match.discriminatorsExhaustive('type')({
      [reviewNextStep]: review =>
        Option.some<SessionNextStepDto>({
          type: reviewNextStep,
          document: Option.getOrNull(review.document),
          dueQuestionCount: review.dueCount,
        }),
      [continueStudyNextStep]: ({ session }) =>
        Option.map(toLatestSessionResponse(session), (latest): SessionNextStepDto => ({
          type: continueStudyNextStep,
          session: latest,
        })),
      [startStudyNextStep]: ({ preview }) =>
        Option.some<SessionNextStepDto>({ type: startStudyNextStep, preview }),
    }),
  )

export const toQuestionNoteResultResponse = (result: {
  questionId: QuestionNoteResult['questionId']
  note: Option.Option<QuestionNote>
}): QuestionNoteResult => ({
  questionId: result.questionId,
  note: Option.match(result.note, {
    onNone: () => null,
    onSome: SharedQuestionNoteResponseMapper.toResponse,
  }),
})

export const toQuestionNoteItemResponse = ({
  note,
  ...item
}: QuestionNoteItem): QuestionNoteItemDto => ({
  ...item,
  note: SharedQuestionNoteResponseMapper.toResponse(note),
})

export const toRewardsResponse = ({ roundReward, badges }: LearningRewards) => ({
  roundReward: Option.getOrNull(roundReward),
  badges,
})
