import type { DateTimeUtc } from '@inzpro/domain/common/date-time'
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
import { Context, type DateTime, type Effect, type Option } from 'effect'
import type { CursorPage, CursorPageRequest, InvalidCursor } from '~api/lib/cursor-pagination.js'
import type {
  DailyPlanRecord,
  DailyPlanSettings,
} from '~api/modules/daily-plan/domain/daily-plan.model.js'
import type {
  LearningRoundNumber,
  LearningRoundProgress,
} from '~api/modules/learning/domain/learning-round.model.js'
import type { ReviewQueue } from '~api/modules/learning/domain/review-queue.model.js'
import type { ReviewCard, StudyDay } from '~api/modules/learning/domain/review-state.model.js'
import type { StudyReadError } from '~api/modules/written-study/application/errors.js'
import type {
  FavoriteQuestionItem,
  QuestionNoteItem,
} from '~api/modules/written-study/domain/personal-question.model.js'
import type { QuestionDetails } from '~api/modules/written-study/domain/question-details.model.js'
import type {
  DocumentQuestion,
  DocumentQuestionPool,
  SessionDocument,
} from '~api/modules/written-study/domain/study-document.model.js'
import type {
  SessionCandidate,
  SessionQuestion,
  SessionQuestionResult,
  StudySession,
  StudySessionResultCounts,
} from '~api/modules/written-study/domain/study-session.model.js'
import type {
  WrittenAnswerOptionStatistics,
  WrittenQuestionStatistics,
} from '~api/modules/written-study/domain/written-statistics.model.js'

export class StudyReader extends Context.Service<
  StudyReader,
  {
    readonly learningRound: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<LearningRoundProgress, StudyReadError>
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
    readonly documents: (
      userId: UserId,
      pathId: QualificationPathId,
      round: LearningRoundNumber,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<DocumentQuestionPool>, StudyReadError | InvalidCursor>
    readonly documentQuestions: (
      userId: UserId,
      pathId: QualificationPathId,
      documentId: ReferenceDocumentId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<DocumentQuestion>, StudyReadError | InvalidCursor>
    readonly nextDocument: (
      userId: UserId,
      pathId: QualificationPathId,
      continuation: {
        readonly round: LearningRoundNumber
        readonly fromDocumentId: Option.Option<ReferenceDocumentId>
        readonly skipsStartDocument: boolean
      },
    ) => Effect.Effect<Option.Option<DocumentQuestionPool>, StudyReadError>
    readonly document: (
      userId: UserId,
      pathId: QualificationPathId,
      round: LearningRoundNumber,
      documentId: ReferenceDocumentId,
    ) => Effect.Effect<Option.Option<DocumentQuestionPool>, StudyReadError>
    readonly unfinishedSession: (
      userId: UserId,
      pathId: QualificationPathId,
      kind: StudySessionKind,
      documentId: Option.Option<ReferenceDocumentId>,
    ) => Effect.Effect<Option.Option<StudySession>, StudyReadError>
    readonly latestSession: (
      userId: UserId,
      pathId: QualificationPathId,
      documentId: Option.Option<ReferenceDocumentId>,
    ) => Effect.Effect<Option.Option<StudySession>, StudyReadError>
    readonly latestUnfinishedSession: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<Option.Option<StudySession>, StudyReadError>
    readonly pathDocument: (
      pathId: QualificationPathId,
      documentId: ReferenceDocumentId,
    ) => Effect.Effect<Option.Option<SessionDocument>, StudyReadError>
    readonly reviewQueue: (
      userId: UserId,
      pathId: QualificationPathId,
      documentId: Option.Option<ReferenceDocumentId>,
      now: DateTimeUtc,
    ) => Effect.Effect<ReviewQueue, StudyReadError>
    readonly reviewCandidates: (
      userId: UserId,
      pathId: QualificationPathId,
      documentId: Option.Option<ReferenceDocumentId>,
      now: DateTimeUtc,
      limit: QuestionCount,
    ) => Effect.Effect<ReadonlyArray<SessionCandidate>, StudyReadError>
    readonly isPathQuestion: (
      pathId: QualificationPathId,
      questionId: WrittenQuestionId,
    ) => Effect.Effect<boolean, StudyReadError>
    readonly questionDetails: (
      userId: UserId,
      pathId: QualificationPathId,
      questionId: WrittenQuestionId,
      now: DateTimeUtc,
    ) => Effect.Effect<Option.Option<QuestionDetails>, StudyReadError>
    readonly favoriteQuestionCount: (
      userId: UserId,
      pathId: QualificationPathId,
      documentId: Option.Option<ReferenceDocumentId>,
    ) => Effect.Effect<QuestionCount, StudyReadError>
    readonly favoriteCandidates: (
      userId: UserId,
      pathId: QualificationPathId,
      documentId: Option.Option<ReferenceDocumentId>,
      limit: QuestionCount,
    ) => Effect.Effect<ReadonlyArray<SessionCandidate>, StudyReadError>
    readonly favoriteQuestions: (
      userId: UserId,
      pathId: QualificationPathId,
      documentId: Option.Option<ReferenceDocumentId>,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<FavoriteQuestionItem>, StudyReadError | InvalidCursor>
    readonly questionNotes: (
      userId: UserId,
      pathId: QualificationPathId,
      documentId: Option.Option<ReferenceDocumentId>,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<QuestionNoteItem>, StudyReadError | InvalidCursor>
    readonly session: (
      userId: UserId,
      pathId: QualificationPathId,
      sessionId: StudySessionId,
    ) => Effect.Effect<Option.Option<StudySession>, StudyReadError>
    readonly sessionQuestion: (
      userId: UserId,
      pathId: QualificationPathId,
      sessionId: StudySessionId,
      position: SessionQuestionPosition,
    ) => Effect.Effect<Option.Option<SessionQuestion>, StudyReadError>
    readonly sessionCandidates: (
      userId: UserId,
      pathId: QualificationPathId,
      round: LearningRoundNumber,
      documentId: ReferenceDocumentId,
      selection: SessionQuestionSelection,
      limit: QuestionCount,
    ) => Effect.Effect<ReadonlyArray<SessionCandidate>, StudyReadError>
    readonly nextOpenPosition: (
      sessionId: StudySessionId,
      position: SessionQuestionPosition,
    ) => Effect.Effect<Option.Option<SessionQuestionPosition>, StudyReadError>
    readonly sessionResultCounts: (
      sessionId: StudySessionId,
    ) => Effect.Effect<StudySessionResultCounts, StudyReadError>
    readonly reviewState: (
      userId: UserId,
      pathId: QualificationPathId,
      questionId: WrittenQuestionId,
    ) => Effect.Effect<Option.Option<ReviewCard>, StudyReadError>
    readonly carriesCurrentContent: (
      questionRevisionId: QuestionRevisionId,
    ) => Effect.Effect<boolean, StudyReadError>
    readonly answeredContentOnStudyDay: (
      userId: UserId,
      pathId: QualificationPathId,
      questionRevisionId: QuestionRevisionId,
      day: StudyDay,
    ) => Effect.Effect<boolean, StudyReadError>
    readonly questionStatistics: (
      questionRevisionId: QuestionRevisionId,
    ) => Effect.Effect<ReadonlyArray<WrittenQuestionStatistics>, StudyReadError>
    readonly answerOptionStatistics: (
      questionRevisionId: QuestionRevisionId,
    ) => Effect.Effect<ReadonlyArray<WrittenAnswerOptionStatistics>, StudyReadError>
    readonly sessionResults: (
      userId: UserId,
      pathId: QualificationPathId,
      sessionId: StudySessionId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<SessionQuestionResult>, StudyReadError | InvalidCursor>
  }
>()('api/modules/study/StudyReader') {}
