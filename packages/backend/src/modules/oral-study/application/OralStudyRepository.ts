import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import type { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import type { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import type { SessionQuestionPosition } from '@inzpro/domain/modules/learning/study-session'
import type {
  OralSelfAssessment,
  OralStudySessionId,
} from '@inzpro/domain/modules/oral-study/oral-study-session'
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
  NewOralEvidence,
  NewOralReviewState,
} from '~backend/modules/oral-study/domain/OralReviewStateModel.js'
import type { OralStatisticSelfAssessment } from '~backend/modules/oral-study/domain/OralStatisticsModel.js'
import type {
  NewOralStudySession,
  OralStudySession,
  StoredOralSelfAssessment,
} from '~backend/modules/oral-study/domain/OralStudySessionModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class OralStudyRepository extends Context.Service<
  OralStudyRepository,
  {
    readonly saveNote: (
      userId: UserId,
      questionId: OralQuestionId,
      text: QuestionNoteText,
    ) => Effect.Effect<QuestionNote, InfrastructureError>
    readonly clearNote: (
      userId: UserId,
      questionId: OralQuestionId,
    ) => Effect.Effect<void, InfrastructureError>
    readonly markFavorite: (
      userId: UserId,
      questionId: OralQuestionId,
    ) => Effect.Effect<void, InfrastructureError>
    readonly unmarkFavorite: (
      userId: UserId,
      questionId: OralQuestionId,
    ) => Effect.Effect<void, InfrastructureError>
    readonly recordLearningEvent: (
      evidence: NewOralEvidence,
    ) => Effect.Effect<LearningEventId, InfrastructureError>
    readonly storeReviewState: (
      state: NewOralReviewState,
    ) => Effect.Effect<void, InfrastructureError>
    readonly recordSelfAssessmentStatistic: (
      statistic: OralStatisticSelfAssessment,
    ) => Effect.Effect<void, InfrastructureError>
    readonly createSession: (
      session: NewOralStudySession,
    ) => Effect.Effect<OralStudySession, InfrastructureError>
    readonly recordSelfAssessment: (
      sessionId: OralStudySessionId,
      position: SessionQuestionPosition,
      oralRevisionId: OralRevisionId,
      selfAssessment: OralSelfAssessment,
      earnedXp: LearningXp,
    ) => Effect.Effect<StoredOralSelfAssessment, InfrastructureError>
    readonly moveSession: (
      sessionId: OralStudySessionId,
      currentPosition: SessionQuestionPosition,
    ) => Effect.Effect<OralStudySession, InfrastructureError>
    readonly endSession: (
      sessionId: OralStudySessionId,
    ) => Effect.Effect<OralStudySession, InfrastructureError>
    readonly recordCoverage: (
      userId: UserId,
      pathId: QualificationPathId,
      questionId: OralQuestionId,
      revisionId: OralRevisionId,
      round: LearningRoundNumber,
    ) => Effect.Effect<void, InfrastructureError>
    readonly storeLearningRound: (
      userId: UserId,
      pathId: QualificationPathId,
      round: LearningRoundNumber,
    ) => Effect.Effect<void, InfrastructureError>
    readonly createDailyPlan: (
      userId: UserId,
      pathId: QualificationPathId,
      plan: NewDailyPlan,
    ) => Effect.Effect<void, InfrastructureError>
    readonly replanDailyPlan: (
      userId: UserId,
      pathId: QualificationPathId,
      plan: NewDailyPlan,
    ) => Effect.Effect<void, InfrastructureError>
    readonly appendDailyPlanSettings: (
      userId: UserId,
      pathId: QualificationPathId,
      settings: DailyPlanSettings,
    ) => Effect.Effect<void, InfrastructureError>
    readonly countDailyPlanAnswer: (
      userId: UserId,
      pathId: QualificationPathId,
      studyDay: DateTime.Utc,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly completeDailyPlanRound: (
      userId: UserId,
      pathId: QualificationPathId,
      studyDay: DateTime.Utc,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly resetPath: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<void, InfrastructureError>
    readonly deleteNotesAndFavorites: (userId: UserId) => Effect.Effect<void, InfrastructureError>
  }
>()('api/modules/oral-study/OralStudyRepository') {}
