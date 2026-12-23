import type { DateTimeUtc } from '@inzpro/domain/common/date-time'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  WrittenQuestionId,
  QuestionRevisionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import type { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import type { LearningEventId } from '@inzpro/domain/modules/learning/review'
import type {
  SessionQuestionPosition,
  StudySessionId,
} from '@inzpro/domain/modules/learning/study-session'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { type Array as Arr, Context, type Effect } from 'effect'
import type { LearningRoundNumber, QuestionNote } from '~backend/modules/learning/public.js'
import type {
  NewReviewState,
  WrittenEvidence,
  WrittenLearner,
} from '~backend/modules/written-study/domain/ReviewStateModel.js'
import type {
  NewSessionAnswer,
  NewStudySession,
  SessionAnswer,
  StudySession,
} from '~backend/modules/written-study/domain/StudySessionModel.js'
import type { WrittenStatisticAnswer } from '~backend/modules/written-study/domain/WrittenStatisticsModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class StudyRepository extends Context.Service<
  StudyRepository,
  {
    readonly createSession: (
      session: NewStudySession,
    ) => Effect.Effect<StudySession, InfrastructureError>
    readonly recordExplanationOpening: (
      sessionId: StudySessionId,
      position: SessionQuestionPosition,
    ) => Effect.Effect<DateTimeUtc, InfrastructureError>
    readonly recordNoteOpening: (
      sessionId: StudySessionId,
      position: SessionQuestionPosition,
    ) => Effect.Effect<DateTimeUtc, InfrastructureError>
    readonly recordAnswer: (
      answer: NewSessionAnswer,
    ) => Effect.Effect<SessionAnswer, InfrastructureError>
    readonly recordLearningEvents: (
      learner: WrittenLearner,
      evidence: Arr.NonEmptyReadonlyArray<WrittenEvidence>,
    ) => Effect.Effect<ReadonlyMap<WrittenQuestionId, LearningEventId>, InfrastructureError>
    readonly storeReviewStates: (
      states: Arr.NonEmptyReadonlyArray<NewReviewState>,
    ) => Effect.Effect<void, InfrastructureError>
    readonly recordAnswerStatistics: (
      statistics: Arr.NonEmptyReadonlyArray<WrittenStatisticAnswer>,
    ) => Effect.Effect<void, InfrastructureError>
    readonly markFavorite: (
      userId: UserId,
      questionId: WrittenQuestionId,
    ) => Effect.Effect<void, InfrastructureError>
    readonly unmarkFavorite: (
      userId: UserId,
      questionId: WrittenQuestionId,
    ) => Effect.Effect<void, InfrastructureError>
    readonly saveNote: (
      userId: UserId,
      questionId: WrittenQuestionId,
      text: QuestionNoteText,
    ) => Effect.Effect<QuestionNote, InfrastructureError>
    readonly clearNote: (
      userId: UserId,
      questionId: WrittenQuestionId,
    ) => Effect.Effect<void, InfrastructureError>
    readonly moveSession: (
      sessionId: StudySessionId,
      currentPosition: SessionQuestionPosition,
    ) => Effect.Effect<StudySession, InfrastructureError>
    readonly endSession: (
      sessionId: StudySessionId,
    ) => Effect.Effect<StudySession, InfrastructureError>
    readonly recordCoverage: (
      userId: UserId,
      pathId: QualificationPathId,
      questionId: WrittenQuestionId,
      revisionId: QuestionRevisionId,
      round: LearningRoundNumber,
    ) => Effect.Effect<void, InfrastructureError>
    readonly storeLearningRound: (
      userId: UserId,
      pathId: QualificationPathId,
      round: LearningRoundNumber,
    ) => Effect.Effect<void, InfrastructureError>
    readonly resetPath: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<void, InfrastructureError>
    readonly deleteNotesAndFavorites: (userId: UserId) => Effect.Effect<void, InfrastructureError>
  }
>()('api/modules/written-study/StudyRepository') {}
