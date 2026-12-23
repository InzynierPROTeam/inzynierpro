import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import type { LearningEventId } from '@inzpro/domain/modules/learning/review'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { type Array as Arr, Context, type Effect } from 'effect'
import type { ReviewCard } from '~backend/modules/learning/public.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { AnswerEvidence, WrittenLearner } from '../../domain/AnswerEvidence.js'
import type { ReviewEvent } from '../../domain/WrittenReviewPolicy.js'

export type RevisionContent = {
  readonly questionRevisionId: QuestionRevisionId
  readonly substantiveRevisionId: QuestionRevisionId
  readonly currentSubstantiveRevisionId: QuestionRevisionId
}

export type StoredReviewEvent = ReviewEvent & {
  readonly questionId: WrittenQuestionId
  readonly substantiveRevisionId: QuestionRevisionId
}

export type NewReviewState = {
  readonly userId: UserId
  readonly qualificationPathId: QualificationPathId
  readonly questionId: WrittenQuestionId
  readonly substantiveRevisionId: QuestionRevisionId
  readonly learningEventId: LearningEventId
  readonly rulesVersion: string
  readonly card: ReviewCard
}

export class ReviewHistoryRepository extends Context.Service<
  ReviewHistoryRepository,
  {
    readonly contents: (
      questionRevisionIds: Arr.NonEmptyReadonlyArray<QuestionRevisionId>,
    ) => Effect.Effect<ReadonlyArray<RevisionContent>, InfrastructureError>
    readonly events: (
      userId: UserId,
      pathId: QualificationPathId,
      questionIds: Arr.NonEmptyReadonlyArray<WrittenQuestionId>,
    ) => Effect.Effect<ReadonlyArray<StoredReviewEvent>, InfrastructureError>
    readonly addEvents: (
      learner: WrittenLearner,
      evidence: Arr.NonEmptyReadonlyArray<AnswerEvidence>,
    ) => Effect.Effect<ReadonlyMap<WrittenQuestionId, LearningEventId>, InfrastructureError>
    readonly cards: (
      userId: UserId,
      pathId: QualificationPathId,
      questionIds: Arr.NonEmptyReadonlyArray<WrittenQuestionId>,
    ) => Effect.Effect<ReadonlyMap<WrittenQuestionId, ReviewCard>, InfrastructureError>
    readonly storeStates: (
      states: Arr.NonEmptyReadonlyArray<NewReviewState>,
    ) => Effect.Effect<void, InfrastructureError>
    readonly deletePath: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/written-study/ReviewHistoryRepository') {}
