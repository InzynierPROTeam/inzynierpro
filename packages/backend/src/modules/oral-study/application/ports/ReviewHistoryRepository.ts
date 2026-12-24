import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import type {
  StudySessionKind,
  SessionQuestionPosition,
} from '@inzpro/domain/modules/learning/study-session'
import type {
  OralStudySessionId,
  OralSelfAssessment,
} from '@inzpro/domain/modules/oral-study/oral-study-session'
import type { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Array as Arr, type DateTime, type Effect, type Option } from 'effect'
import type { ReviewCard } from '~backend/modules/learning/public.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export type OralLearner = {
  readonly userId: UserId
  readonly qualificationPathId: QualificationPathId
  readonly goalVersion: UserExamGoalVersion
}

export type AssessmentEvidence = {
  readonly questionId: OralQuestionId
  readonly oralRevisionId: OralRevisionId
  readonly sessionId: OralStudySessionId
  readonly position: SessionQuestionPosition
  readonly selfAssessment: OralSelfAssessment
  readonly mode: StudySessionKind
  readonly answeredAt: DateTime.Utc
}

export type RevisionContent = {
  readonly oralRevisionId: OralRevisionId
  readonly substantiveRevisionId: OralRevisionId
  readonly currentSubstantiveRevisionId: OralRevisionId
}

export type StoredReviewEvent = {
  readonly questionId: OralQuestionId
  readonly substantiveRevisionId: OralRevisionId
  readonly selfAssessment: Option.Option<OralSelfAssessment>
  readonly isCorrect: Option.Option<boolean>
  readonly answeredAt: DateTime.Utc
}

export type NewReviewState = {
  readonly userId: UserId
  readonly qualificationPathId: QualificationPathId
  readonly questionId: OralQuestionId
  readonly substantiveRevisionId: OralRevisionId
  readonly rulesVersion: string
  readonly card: ReviewCard
}

export class ReviewHistoryRepository extends Context.Service<
  ReviewHistoryRepository,
  {
    readonly contents: (
      oralRevisionIds: Arr.NonEmptyReadonlyArray<OralRevisionId>,
    ) => Effect.Effect<ReadonlyArray<RevisionContent>, InfrastructureError>
    readonly events: (
      userId: UserId,
      pathId: QualificationPathId,
      questionIds: Arr.NonEmptyReadonlyArray<OralQuestionId>,
    ) => Effect.Effect<ReadonlyArray<StoredReviewEvent>, InfrastructureError>
    readonly addEvent: (
      learner: OralLearner,
      evidence: AssessmentEvidence,
      rulesVersion: string,
    ) => Effect.Effect<void, InfrastructureError>
    readonly storeStates: (
      states: Arr.NonEmptyReadonlyArray<NewReviewState>,
    ) => Effect.Effect<void, InfrastructureError>
    readonly deletePath: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/oral-study/ReviewHistoryRepository') {}
