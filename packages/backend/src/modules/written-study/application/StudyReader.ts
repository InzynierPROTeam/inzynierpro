import type { DailyPlanSettingsVersion } from '@inzpro/domain/modules/daily-plan/daily-plan'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  QuestionCount,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import type {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import type {
  SessionQuestionPosition,
  SessionQuestionSelection,
  StudySessionId,
  StudySessionKind,
} from '@inzpro/domain/modules/learning/study-session'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { type Array as Arr, Context, type DateTime, type Effect, type Option } from 'effect'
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
import type {
  FavoriteQuestionItem,
  QuestionNoteItem,
} from '~backend/modules/written-study/domain/PersonalQuestionModel.js'
import type { QuestionAnnotation } from '~backend/modules/written-study/domain/PersonalQuestionModel.js'
import type { QuestionDetails } from '~backend/modules/written-study/domain/QuestionDetailsModel.js'
import type { RevisionContent } from '~backend/modules/written-study/domain/ReviewStateModel.js'
import type {
  DocumentQuestion,
  DocumentQuestionPool,
  SessionDocument,
} from '~backend/modules/written-study/domain/StudyDocumentModel.js'
import type {
  SessionCandidate,
  SessionQuestion,
  SessionQuestionResult,
  StudySession,
  StudySessionResultCounts,
} from '~backend/modules/written-study/domain/StudySessionModel.js'
import type {
  WrittenAnswerOptionStatistics,
  WrittenQuestionStatistics,
} from '~backend/modules/written-study/domain/WrittenStatisticsModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class StudyReader extends Context.Service<
  StudyReader,
  {
    readonly learningRound: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<LearningRoundProgress, InfrastructureError>
    readonly dailyPlan: (
      userId: UserId,
      pathId: QualificationPathId,
      studyDay: DateTime.Utc,
    ) => Effect.Effect<Option.Option<DailyPlanRecord>, InfrastructureError>
    readonly firstDailyPlanOfPace: (
      userId: UserId,
      pathId: QualificationPathId,
      round: LearningRoundNumber,
      settingsVersion: DailyPlanSettingsVersion,
    ) => Effect.Effect<Option.Option<DailyPlanRecord>, InfrastructureError>
    readonly dailyPlanSettings: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<DailyPlanSettings, InfrastructureError>
    readonly documents: (
      userId: UserId,
      pathId: QualificationPathId,
      round: LearningRoundNumber,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<DocumentQuestionPool>, InfrastructureError | InvalidCursor>
    readonly documentQuestions: (
      userId: UserId,
      pathId: QualificationPathId,
      documentId: ReferenceDocumentId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<DocumentQuestion>, InfrastructureError | InvalidCursor>
    readonly nextDocument: (
      userId: UserId,
      pathId: QualificationPathId,
      continuation: {
        readonly round: LearningRoundNumber
        readonly fromDocumentId: Option.Option<ReferenceDocumentId>
        readonly skipsStartDocument: boolean
      },
    ) => Effect.Effect<Option.Option<DocumentQuestionPool>, InfrastructureError>
    readonly document: (
      userId: UserId,
      pathId: QualificationPathId,
      round: LearningRoundNumber,
      documentId: ReferenceDocumentId,
    ) => Effect.Effect<Option.Option<DocumentQuestionPool>, InfrastructureError>
    readonly unfinishedSession: (
      userId: UserId,
      pathId: QualificationPathId,
      kind: StudySessionKind,
      documentId: Option.Option<ReferenceDocumentId>,
    ) => Effect.Effect<Option.Option<StudySession>, InfrastructureError>
    readonly latestSession: (
      userId: UserId,
      pathId: QualificationPathId,
      documentId: Option.Option<ReferenceDocumentId>,
    ) => Effect.Effect<Option.Option<StudySession>, InfrastructureError>
    readonly latestUnfinishedSession: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<Option.Option<StudySession>, InfrastructureError>
    readonly pathDocument: (
      pathId: QualificationPathId,
      documentId: ReferenceDocumentId,
    ) => Effect.Effect<Option.Option<SessionDocument>, InfrastructureError>
    readonly reviewQueue: (
      userId: UserId,
      pathId: QualificationPathId,
      documentId: Option.Option<ReferenceDocumentId>,
      moment: StudyMoment,
    ) => Effect.Effect<ReviewQueue, InfrastructureError>
    readonly reviewCandidates: (
      userId: UserId,
      pathId: QualificationPathId,
      documentId: Option.Option<ReferenceDocumentId>,
      moment: StudyMoment,
      limit: QuestionCount,
    ) => Effect.Effect<ReadonlyArray<SessionCandidate>, InfrastructureError>
    readonly isPathQuestion: (
      pathId: QualificationPathId,
      questionId: WrittenQuestionId,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly questionDetails: (
      userId: UserId,
      pathId: QualificationPathId,
      questionId: WrittenQuestionId,
      today: StudyDay,
    ) => Effect.Effect<Option.Option<QuestionDetails>, InfrastructureError>
    readonly favoriteQuestionCount: (
      userId: UserId,
      pathId: QualificationPathId,
      documentId: Option.Option<ReferenceDocumentId>,
    ) => Effect.Effect<QuestionCount, InfrastructureError>
    readonly favoriteCandidates: (
      userId: UserId,
      pathId: QualificationPathId,
      documentId: Option.Option<ReferenceDocumentId>,
      limit: QuestionCount,
    ) => Effect.Effect<ReadonlyArray<SessionCandidate>, InfrastructureError>
    readonly favoriteQuestions: (
      userId: UserId,
      pathId: QualificationPathId,
      documentId: Option.Option<ReferenceDocumentId>,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<FavoriteQuestionItem>, InfrastructureError | InvalidCursor>
    readonly questionNotes: (
      userId: UserId,
      pathId: QualificationPathId,
      documentId: Option.Option<ReferenceDocumentId>,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<QuestionNoteItem>, InfrastructureError | InvalidCursor>
    readonly session: (
      userId: UserId,
      pathId: QualificationPathId,
      sessionId: StudySessionId,
    ) => Effect.Effect<Option.Option<StudySession>, InfrastructureError>
    readonly sessionQuestion: (
      userId: UserId,
      pathId: QualificationPathId,
      sessionId: StudySessionId,
      position: SessionQuestionPosition,
    ) => Effect.Effect<Option.Option<SessionQuestion>, InfrastructureError>
    readonly sessionCandidates: (
      userId: UserId,
      pathId: QualificationPathId,
      round: LearningRoundNumber,
      documentId: ReferenceDocumentId,
      selection: SessionQuestionSelection,
      limit: QuestionCount,
    ) => Effect.Effect<ReadonlyArray<SessionCandidate>, InfrastructureError>
    readonly nextOpenPosition: (
      sessionId: StudySessionId,
      position: SessionQuestionPosition,
    ) => Effect.Effect<Option.Option<SessionQuestionPosition>, InfrastructureError>
    readonly sessionResultCounts: (
      sessionId: StudySessionId,
    ) => Effect.Effect<StudySessionResultCounts, InfrastructureError>
    readonly reviewStates: (
      userId: UserId,
      pathId: QualificationPathId,
      questionIds: Arr.NonEmptyReadonlyArray<WrittenQuestionId>,
    ) => Effect.Effect<ReadonlyMap<WrittenQuestionId, ReviewCard>, InfrastructureError>
    readonly revisionContents: (
      questionRevisionIds: Arr.NonEmptyReadonlyArray<QuestionRevisionId>,
    ) => Effect.Effect<ReadonlyMap<QuestionRevisionId, RevisionContent>, InfrastructureError>
    readonly answeredContentOnStudyDay: (
      userId: UserId,
      pathId: QualificationPathId,
      questionRevisionIds: Arr.NonEmptyReadonlyArray<QuestionRevisionId>,
      day: StudyDay,
    ) => Effect.Effect<ReadonlyArray<QuestionRevisionId>, InfrastructureError>
    readonly questionAnnotations: (
      userId: UserId,
      questionIds: Arr.NonEmptyReadonlyArray<WrittenQuestionId>,
    ) => Effect.Effect<ReadonlyMap<WrittenQuestionId, QuestionAnnotation>, InfrastructureError>
    readonly questionStatistics: (
      questionRevisionId: QuestionRevisionId,
    ) => Effect.Effect<ReadonlyArray<WrittenQuestionStatistics>, InfrastructureError>
    readonly answerOptionStatistics: (
      questionRevisionId: QuestionRevisionId,
    ) => Effect.Effect<ReadonlyArray<WrittenAnswerOptionStatistics>, InfrastructureError>
    readonly sessionResults: (
      userId: UserId,
      pathId: QualificationPathId,
      sessionId: StudySessionId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<SessionQuestionResult>, InfrastructureError | InvalidCursor>
  }
>()('api/modules/written-study/StudyReader') {}
