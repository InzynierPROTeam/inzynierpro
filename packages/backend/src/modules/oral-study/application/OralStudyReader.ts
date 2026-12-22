import type { DailyPlanSettingsVersion } from '@inzpro/domain/modules/daily-plan/daily-plan'
import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import type { SessionQuestionPosition } from '@inzpro/domain/modules/learning/study-session'
import type { OralStudySessionId } from '@inzpro/domain/modules/oral-study/oral-study-session'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type DateTime, type Effect, type Option } from 'effect'
import type {
  CursorPage,
  CursorPageRequest,
  InvalidCursor,
} from '~backend/database/CursorPagination.js'
import type {
  DailyPlanRecord,
  DailyPlanSettings,
} from '~backend/modules/daily-plan/domain/DailyPlanModel.js'
import type {
  LearningRoundNumber,
  LearningRoundProgress,
} from '~backend/modules/learning/domain/LearningRoundModel.js'
import type { ReviewQueue } from '~backend/modules/learning/domain/ReviewQueueModel.js'
import type {
  ReviewCard,
  StudyDay,
  StudyMoment,
} from '~backend/modules/learning/domain/ReviewStateModel.js'
import type { StudyReadError } from '~backend/modules/oral-study/application/Errors.js'
import type {
  OralCategoryQuestion,
  OralCategoryQuestionPool,
} from '~backend/modules/oral-study/domain/OralCategoryModel.js'
import type {
  OralFavoriteQuestionItem,
  OralQuestionNoteItem,
} from '~backend/modules/oral-study/domain/OralPersonalQuestionModel.js'
import type { OralQuestionDetails } from '~backend/modules/oral-study/domain/OralQuestionDetailsModel.js'
import type { OralSelfAssessmentStatistics } from '~backend/modules/oral-study/domain/OralStatisticsModel.js'
import type {
  OralSessionCandidate,
  OralSessionQuestion,
  OralSessionQuestionResult,
  OralSessionResultCounts,
  OralStudySession,
} from '~backend/modules/oral-study/domain/OralStudySessionModel.js'

export class OralStudyReader extends Context.Service<
  OralStudyReader,
  {
    readonly questionDetails: (
      userId: UserId,
      pathId: QualificationPathId,
      questionId: OralQuestionId,
      districtChamberId: Option.Option<DistrictChamberId>,
      today: StudyDay,
    ) => Effect.Effect<Option.Option<OralQuestionDetails>, StudyReadError>
    readonly isPathQuestion: (
      pathId: QualificationPathId,
      questionId: OralQuestionId,
    ) => Effect.Effect<boolean, StudyReadError>
    readonly favoriteQuestionCount: (
      userId: UserId,
      pathId: QualificationPathId,
      categoryId: Option.Option<OralQuestionCategoryId>,
    ) => Effect.Effect<QuestionCount, StudyReadError>
    readonly favoriteCandidates: (
      userId: UserId,
      pathId: QualificationPathId,
      categoryId: Option.Option<OralQuestionCategoryId>,
      limit: QuestionCount,
    ) => Effect.Effect<ReadonlyArray<OralSessionCandidate>, StudyReadError>
    readonly favoriteQuestions: (
      userId: UserId,
      pathId: QualificationPathId,
      categoryId: Option.Option<OralQuestionCategoryId>,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<OralFavoriteQuestionItem>, StudyReadError | InvalidCursor>
    readonly questionNotes: (
      userId: UserId,
      pathId: QualificationPathId,
      categoryId: Option.Option<OralQuestionCategoryId>,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<OralQuestionNoteItem>, StudyReadError | InvalidCursor>
    readonly unfinishedFavoritesSession: (
      userId: UserId,
      pathId: QualificationPathId,
      categoryId: Option.Option<OralQuestionCategoryId>,
    ) => Effect.Effect<Option.Option<OralStudySession>, StudyReadError>
    readonly reviewQueue: (
      userId: UserId,
      pathId: QualificationPathId,
      categoryId: Option.Option<OralQuestionCategoryId>,
      moment: StudyMoment,
      reportedIn: Option.Option<DistrictChamberId>,
    ) => Effect.Effect<ReviewQueue, StudyReadError>
    readonly reviewCandidates: (
      userId: UserId,
      pathId: QualificationPathId,
      categoryId: Option.Option<OralQuestionCategoryId>,
      moment: StudyMoment,
      limit: QuestionCount,
      reportedIn: Option.Option<DistrictChamberId>,
    ) => Effect.Effect<ReadonlyArray<OralSessionCandidate>, StudyReadError>
    readonly unfinishedReviewSession: (
      userId: UserId,
      pathId: QualificationPathId,
      categoryId: Option.Option<OralQuestionCategoryId>,
    ) => Effect.Effect<Option.Option<OralStudySession>, StudyReadError>
    readonly reviewState: (
      userId: UserId,
      pathId: QualificationPathId,
      questionId: OralQuestionId,
    ) => Effect.Effect<Option.Option<ReviewCard>, StudyReadError>
    readonly carriesCurrentContent: (
      oralRevisionId: OralRevisionId,
    ) => Effect.Effect<boolean, StudyReadError>
    readonly answeredContentOnStudyDay: (
      userId: UserId,
      pathId: QualificationPathId,
      oralRevisionId: OralRevisionId,
      day: StudyDay,
    ) => Effect.Effect<boolean, StudyReadError>
    readonly dailyPlan: (
      userId: UserId,
      pathId: QualificationPathId,
      studyDay: DateTime.Utc,
    ) => Effect.Effect<Option.Option<DailyPlanRecord>, StudyReadError>
    readonly firstDailyPlanOfPace: (
      userId: UserId,
      pathId: QualificationPathId,
      round: LearningRoundNumber,
      settingsVersion: DailyPlanSettingsVersion,
    ) => Effect.Effect<Option.Option<DailyPlanRecord>, StudyReadError>
    readonly dailyPlanSettings: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<DailyPlanSettings, StudyReadError>
    readonly learningRound: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<LearningRoundProgress, StudyReadError>
    readonly categories: (
      userId: UserId,
      pathId: QualificationPathId,
      round: LearningRoundNumber,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<OralCategoryQuestionPool>, StudyReadError | InvalidCursor>
    readonly categoryQuestions: (
      userId: UserId,
      pathId: QualificationPathId,
      categoryId: OralQuestionCategoryId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<OralCategoryQuestion>, StudyReadError | InvalidCursor>
    readonly category: (
      userId: UserId,
      pathId: QualificationPathId,
      round: LearningRoundNumber,
      categoryId: OralQuestionCategoryId,
      reportedIn: Option.Option<DistrictChamberId>,
    ) => Effect.Effect<Option.Option<OralCategoryQuestionPool>, StudyReadError>
    readonly nextCategory: (
      userId: UserId,
      pathId: QualificationPathId,
      continuation: {
        readonly round: LearningRoundNumber
        readonly fromCategoryId: Option.Option<OralQuestionCategoryId>
        readonly skipsStartCategory: boolean
      },
      reportedIn: Option.Option<DistrictChamberId>,
    ) => Effect.Effect<Option.Option<OralCategoryQuestionPool>, StudyReadError>
    readonly sessionCandidates: (
      userId: UserId,
      pathId: QualificationPathId,
      round: LearningRoundNumber,
      categoryId: OralQuestionCategoryId,
      limit: QuestionCount,
      reportedIn: Option.Option<DistrictChamberId>,
    ) => Effect.Effect<ReadonlyArray<OralSessionCandidate>, StudyReadError>
    readonly unfinishedSession: (
      userId: UserId,
      pathId: QualificationPathId,
      categoryId: OralQuestionCategoryId,
    ) => Effect.Effect<Option.Option<OralStudySession>, StudyReadError>
    readonly latestSession: (
      userId: UserId,
      pathId: QualificationPathId,
      categoryId: Option.Option<OralQuestionCategoryId>,
    ) => Effect.Effect<Option.Option<OralStudySession>, StudyReadError>
    readonly latestUnfinishedSession: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<Option.Option<OralStudySession>, StudyReadError>
    readonly session: (
      userId: UserId,
      pathId: QualificationPathId,
      sessionId: OralStudySessionId,
    ) => Effect.Effect<Option.Option<OralStudySession>, StudyReadError>
    readonly sessionQuestion: (
      userId: UserId,
      pathId: QualificationPathId,
      sessionId: OralStudySessionId,
      position: SessionQuestionPosition,
      districtChamberId: Option.Option<DistrictChamberId>,
    ) => Effect.Effect<Option.Option<OralSessionQuestion>, StudyReadError>
    readonly nextOpenPosition: (
      sessionId: OralStudySessionId,
      position: SessionQuestionPosition,
    ) => Effect.Effect<Option.Option<SessionQuestionPosition>, StudyReadError>
    readonly sessionResultCounts: (
      sessionId: OralStudySessionId,
    ) => Effect.Effect<OralSessionResultCounts, StudyReadError>
    readonly sessionResults: (
      userId: UserId,
      pathId: QualificationPathId,
      sessionId: OralStudySessionId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<OralSessionQuestionResult>, StudyReadError | InvalidCursor>
    readonly selfAssessmentStatistics: (
      oralRevisionId: OralRevisionId,
    ) => Effect.Effect<ReadonlyArray<OralSelfAssessmentStatistics>, StudyReadError>
  }
>()('api/modules/oral-study/OralStudyReader') {}
