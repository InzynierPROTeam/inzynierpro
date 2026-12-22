import type { DateTimeUtc } from '@inzpro/domain/common/date-time'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  WrittenQuestionId,
  QuestionRevisionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import type { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import type {
  SessionQuestionPosition,
  StudySessionId,
} from '@inzpro/domain/modules/learning/study-session'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type DateTime, type Effect } from 'effect'
import type {
  DailyPlanSettings,
  NewDailyPlan,
} from '~backend/modules/daily-plan/domain/DailyPlanModel.js'
import type { LearningRoundNumber } from '~backend/modules/learning/domain/LearningRoundModel.js'
import type { QuestionNote } from '~backend/modules/learning/domain/QuestionNoteModel.js'
import type { LearningEventId } from '~backend/modules/learning/domain/ReviewStateModel.js'
import type {
  QuestionNoteWriteError,
  StudyWriteError,
} from '~backend/modules/written-study/application/Errors.js'
import type {
  LearningEventContext,
  NewReviewState,
  NewWrittenEvidence,
} from '~backend/modules/written-study/domain/ReviewStateModel.js'
import type {
  NewSessionAnswer,
  NewStudySession,
  SessionAnswer,
  StudySession,
} from '~backend/modules/written-study/domain/StudySessionModel.js'
import type { WrittenStatisticAnswer } from '~backend/modules/written-study/domain/WrittenStatisticsModel.js'

export class StudyRepository extends Context.Service<
  StudyRepository,
  {
    readonly createSession: (
      session: NewStudySession,
    ) => Effect.Effect<StudySession, StudyWriteError>
    readonly recordExplanationOpening: (
      sessionId: StudySessionId,
      position: SessionQuestionPosition,
    ) => Effect.Effect<DateTimeUtc, StudyWriteError>
    readonly recordNoteOpening: (
      sessionId: StudySessionId,
      position: SessionQuestionPosition,
    ) => Effect.Effect<DateTimeUtc, StudyWriteError>
    readonly recordAnswer: (
      answer: NewSessionAnswer,
    ) => Effect.Effect<SessionAnswer, StudyWriteError>
    readonly recordLearningEvent: (
      evidence: NewWrittenEvidence,
      context: LearningEventContext,
    ) => Effect.Effect<LearningEventId, StudyWriteError>
    readonly storeReviewState: (state: NewReviewState) => Effect.Effect<void, StudyWriteError>
    readonly recordAnswerStatistic: (
      statistic: WrittenStatisticAnswer,
    ) => Effect.Effect<void, StudyWriteError>
    readonly markFavorite: (
      userId: UserId,
      questionId: WrittenQuestionId,
    ) => Effect.Effect<void, StudyWriteError>
    readonly unmarkFavorite: (
      userId: UserId,
      questionId: WrittenQuestionId,
    ) => Effect.Effect<void, StudyWriteError>
    readonly saveNote: (
      userId: UserId,
      questionId: WrittenQuestionId,
      text: QuestionNoteText,
    ) => Effect.Effect<QuestionNote, QuestionNoteWriteError>
    readonly clearNote: (
      userId: UserId,
      questionId: WrittenQuestionId,
    ) => Effect.Effect<void, StudyWriteError>
    readonly moveSession: (
      sessionId: StudySessionId,
      currentPosition: SessionQuestionPosition,
    ) => Effect.Effect<StudySession, StudyWriteError>
    readonly endSession: (sessionId: StudySessionId) => Effect.Effect<StudySession, StudyWriteError>
    readonly recordCoverage: (
      userId: UserId,
      pathId: QualificationPathId,
      questionId: WrittenQuestionId,
      revisionId: QuestionRevisionId,
      round: LearningRoundNumber,
    ) => Effect.Effect<void, StudyWriteError>
    readonly storeLearningRound: (
      userId: UserId,
      pathId: QualificationPathId,
      round: LearningRoundNumber,
    ) => Effect.Effect<void, StudyWriteError>
    readonly createDailyPlan: (
      userId: UserId,
      pathId: QualificationPathId,
      plan: NewDailyPlan,
    ) => Effect.Effect<void, StudyWriteError>
    readonly replanDailyPlan: (
      userId: UserId,
      pathId: QualificationPathId,
      plan: NewDailyPlan,
    ) => Effect.Effect<void, StudyWriteError>
    readonly appendDailyPlanSettings: (
      userId: UserId,
      pathId: QualificationPathId,
      settings: DailyPlanSettings,
    ) => Effect.Effect<void, StudyWriteError>
    readonly countDailyPlanAnswer: (
      userId: UserId,
      pathId: QualificationPathId,
      studyDay: DateTime.Utc,
    ) => Effect.Effect<boolean, StudyWriteError>
    readonly completeDailyPlanRound: (
      userId: UserId,
      pathId: QualificationPathId,
      studyDay: DateTime.Utc,
    ) => Effect.Effect<boolean, StudyWriteError>
    readonly resetPath: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<void, StudyWriteError>
    readonly deleteNotesAndFavorites: (userId: UserId) => Effect.Effect<void, StudyWriteError>
  }
>()('api/modules/written-study/StudyRepository') {}
