import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { examMode } from '@inzpro/domain/modules/learning/review'
import { Array as Arr, Context, Effect, Layer, Option } from 'effect'
import { type ReviewCard, ReviewScheduler, studyDayOf } from '~backend/modules/learning/public.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import {
  type AnswerEvidence,
  EvidenceSource,
  type ExamAnswerEvidenceBatch,
  type WrittenLearner,
} from '../domain/AnswerEvidence.js'
import * as WrittenReviewPolicy from '../domain/WrittenReviewPolicy.js'
import { AnswerStatisticsRepository } from './ports/AnswerStatisticsRepository.js'
import { type NewReviewState, ReviewHistoryRepository } from './ports/ReviewHistoryRepository.js'

export class WrittenEvidence extends Context.Service<
  WrittenEvidence,
  {
    readonly record: (
      learner: WrittenLearner,
      evidence: ReadonlyArray<AnswerEvidence>,
    ) => Effect.Effect<ReadonlyMap<WrittenQuestionId, ReviewCard>, InfrastructureError>
    readonly recordExamAnswers: (
      batch: ExamAnswerEvidenceBatch,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/written-study/WrittenEvidence') {
  static readonly layer = Layer.effect(
    WrittenEvidence,
    Effect.gen(function* () {
      const reviewHistoryRepository = yield* ReviewHistoryRepository
      const answerStatisticsRepository = yield* AnswerStatisticsRepository
      const reviewScheduler = yield* ReviewScheduler

      const record = Effect.fn('WrittenEvidence.record')(function* (
        learner: WrittenLearner,
        evidence: ReadonlyArray<AnswerEvidence>,
      ) {
        const previousCards = new Map<WrittenQuestionId, ReviewCard>()

        if (!Arr.isReadonlyArrayNonEmpty(evidence)) {
          return previousCards
        }

        const { userId, qualificationPathId } = learner

        const contents = yield* reviewHistoryRepository.contents(
          Arr.map(evidence, answer => answer.questionRevisionId),
        )

        const history = yield* reviewHistoryRepository.events(
          userId,
          qualificationPathId,
          Arr.map(evidence, answer => answer.questionId),
        )

        const eventIds = yield* reviewHistoryRepository.addEvents(learner, evidence)

        const states = evidence.flatMap((answer): ReadonlyArray<NewReviewState> => {
          const { questionId, questionRevisionId } = answer
          const content = contents.find(found => found.questionRevisionId === questionRevisionId)
          const learningEventId = eventIds.get(questionId)

          if (content === undefined || learningEventId === undefined) {
            return []
          }

          const earlier = history.filter(
            event =>
              event.questionId === questionId &&
              event.substantiveRevisionId === content.currentSubstantiveRevisionId,
          )

          const schedule: WrittenReviewPolicy.ScheduleReview = (card, rating, at) =>
            reviewScheduler.review(questionId, card, rating, at)

          const previous = WrittenReviewPolicy.replayReviews(earlier, schedule)

          if (Option.isSome(previous)) {
            previousCards.set(questionId, previous.value.card)
          }

          if (content.substantiveRevisionId !== content.currentSubstantiveRevisionId) {
            return []
          }

          return WrittenReviewPolicy.replayReviews(
            [...earlier, { ...answer, id: learningEventId }],
            schedule,
          ).pipe(
            Option.map(projection => ({
              userId,
              qualificationPathId,
              questionId,
              substantiveRevisionId: content.substantiveRevisionId,
              rulesVersion: WrittenReviewPolicy.writtenReviewRulesVersion,
              ...projection,
            })),
            Option.toArray,
          )
        })

        if (Arr.isReadonlyArrayNonEmpty(states)) {
          yield* reviewHistoryRepository.storeStates(states)
        }

        yield* answerStatisticsRepository.record(
          Arr.map(evidence, answer => ({
            questionRevisionId: answer.questionRevisionId,
            answerId: answer.answerId,
            isCorrect: answer.isCorrect,
            mode: answer.mode,
            assistance: answer.assistance,
            studyDay: studyDayOf(answer.answeredAt).start,
          })),
        )

        return previousCards
      })

      return WrittenEvidence.of({
        record,
        recordExamAnswers: Effect.fn('WrittenEvidence.recordExamAnswers')(function* ({
          userId,
          pathId,
          goalVersion,
          attemptId,
          answers,
        }) {
          yield* record(
            { userId, qualificationPathId: pathId, goalVersion },
            answers.map(({ position, ...answer }) => ({
              ...answer,
              mode: examMode,
              assistance: WrittenReviewPolicy.noAssistance,
              source: EvidenceSource.MockExamAnswer({ attemptId, position }),
            })),
          )
        }),
      })
    }),
  )
}
