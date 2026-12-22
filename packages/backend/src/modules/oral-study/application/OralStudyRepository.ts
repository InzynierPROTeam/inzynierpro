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
} from '~api/modules/daily-plan/domain/daily-plan.model.js'
import type { LearningRoundNumber } from '~api/modules/learning/domain/learning-round.model.js'
import type { QuestionNote } from '~api/modules/learning/domain/question-note.model.js'
import type { LearningEventId } from '~api/modules/learning/domain/review-state.model.js'
import type { QuestionNoteWriteError } from '~api/modules/oral-study/application/errors.js'
import type { StudyWriteError } from '~api/modules/oral-study/application/errors.js'
import type {
  NewOralEvidence,
  NewOralReviewState,
} from '~api/modules/oral-study/domain/oral-review-state.model.js'
import type { OralStatisticSelfAssessment } from '~api/modules/oral-study/domain/oral-statistics.model.js'
import type {
  NewOralStudySession,
  OralStudySession,
  StoredOralSelfAssessment,
} from '~api/modules/oral-study/domain/oral-study-session.model.js'

export class OralStudyRepository extends Context.Service<
  OralStudyRepository,
  {
    readonly saveNote: (
      userId: UserId,
      questionId: OralQuestionId,
      text: QuestionNoteText,
    ) => Effect.Effect<QuestionNote, QuestionNoteWriteError>
    readonly clearNote: (
      userId: UserId,
      questionId: OralQuestionId,
    ) => Effect.Effect<void, StudyWriteError>
    readonly markFavorite: (
      userId: UserId,
      questionId: OralQuestionId,
    ) => Effect.Effect<void, StudyWriteError>
    readonly unmarkFavorite: (
      userId: UserId,
      questionId: OralQuestionId,
    ) => Effect.Effect<void, StudyWriteError>
    readonly recordLearningEvent: (
      evidence: NewOralEvidence,
    ) => Effect.Effect<LearningEventId, StudyWriteError>
    readonly storeReviewState: (state: NewOralReviewState) => Effect.Effect<void, StudyWriteError>
    readonly recordSelfAssessmentStatistic: (
      statistic: OralStatisticSelfAssessment,
    ) => Effect.Effect<void, StudyWriteError>
    readonly createSession: (
      session: NewOralStudySession,
    ) => Effect.Effect<OralStudySession, StudyWriteError>
    readonly recordSelfAssessment: (
      sessionId: OralStudySessionId,
      position: SessionQuestionPosition,
      oralRevisionId: OralRevisionId,
      selfAssessment: OralSelfAssessment,
      earnedXp: LearningXp,
    ) => Effect.Effect<StoredOralSelfAssessment, StudyWriteError>
    readonly moveSession: (
      sessionId: OralStudySessionId,
      currentPosition: SessionQuestionPosition,
    ) => Effect.Effect<OralStudySession, StudyWriteError>
    readonly endSession: (
      sessionId: OralStudySessionId,
    ) => Effect.Effect<OralStudySession, StudyWriteError>
    readonly recordCoverage: (
      userId: UserId,
      pathId: QualificationPathId,
      questionId: OralQuestionId,
      revisionId: OralRevisionId,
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
>()('api/modules/oral-study/OralStudyRepository') {}
