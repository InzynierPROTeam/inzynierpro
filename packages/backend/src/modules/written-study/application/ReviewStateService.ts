import { Array as Arr, Context, DateTime, Effect, Layer, Option } from 'effect'
import { ReviewScheduler } from '~backend/modules/learning/application/ReviewSchedulerService.js'
import { studyDayOf } from '~backend/modules/learning/domain/StudyDayRules.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import {
  type WrittenEvidence,
  type WrittenLearner,
  writtenReviewRulesVersion,
} from '../domain/ReviewStateModel.js'
import { writtenReviewRating } from '../domain/ReviewStateRules.js'
import { StudyReader } from './StudyReader.js'
import { StudyRepository } from './StudyRepository.js'

export class WrittenReviewService extends Context.Service<
  WrittenReviewService,
  {
    readonly recordWrittenEvidence: (
      learner: WrittenLearner,
      evidence: ReadonlyArray<WrittenEvidence>,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('api/modules/written-study/WrittenReviewService') {
  static readonly layer = Layer.effect(
    WrittenReviewService,
    Effect.gen(function* () {
      const studyReader = yield* StudyReader
      const studyRepository = yield* StudyRepository
      const reviewScheduler = yield* ReviewScheduler

      const contentAnsweredOnAnswerDay = Effect.fnUntraced(function* (
        { userId, qualificationPathId }: WrittenLearner,
        evidence: ReadonlyArray<WrittenEvidence>,
      ) {
        const answersByDay = Arr.groupBy(evidence, answer =>
          String(studyDayOf(answer.answeredAt).start.epochMilliseconds),
        )

        const answered = yield* Effect.forEach(Object.values(answersByDay), answers =>
          studyReader.answeredContentOnStudyDay(
            userId,
            qualificationPathId,
            Arr.map(answers, answer => answer.questionRevisionId),
            studyDayOf(answers[0].answeredAt),
          ),
        )

        return new Set(answered.flat())
      })

      const recordWrittenEvidence = Effect.fn('WrittenReviewService.recordWrittenEvidence')(
        function* (learner: WrittenLearner, evidence: ReadonlyArray<WrittenEvidence>) {
          if (!Arr.isReadonlyArrayNonEmpty(evidence)) {
            return
          }

          const { userId, qualificationPathId } = learner

          const contents = yield* studyReader.revisionContents(
            Arr.map(evidence, answer => answer.questionRevisionId),
          )

          const answeredOnDay = yield* contentAnsweredOnAnswerDay(learner, evidence)

          const cards = yield* studyReader.reviewStates(
            userId,
            qualificationPathId,
            Arr.map(evidence, answer => answer.questionId),
          )

          const eventIds = yield* studyRepository.recordLearningEvents(learner, evidence)

          const states = evidence.flatMap(answer => {
            const { questionId, questionRevisionId, answeredAt } = answer
            const content = contents.get(questionRevisionId)
            const learningEventId = eventIds.get(questionId)

            if (content === undefined || learningEventId === undefined) {
              return []
            }

            const card = Option.fromUndefinedOr(cards.get(questionId))

            const newerReviewAt = card.pipe(
              Option.flatMap(({ lastReviewAt }) => lastReviewAt),
              Option.filter(DateTime.isGreaterThan(answeredAt)),
            )

            const rating = writtenReviewRating({
              isCorrect: answer.isCorrect,
              assistance: answer.assistance,
              isNewCard: Option.isNone(card),
              isFirstAnswerOfStudyDay: !answeredOnDay.has(questionRevisionId),
              isOlderThanReview: Option.isSome(newerReviewAt),
              answersCurrentContent: content.isCurrent,
            })

            return Option.toArray(rating).map(value => ({
              userId,
              qualificationPathId,
              questionId,
              substantiveRevisionId: content.substantiveRevisionId,
              learningEventId,
              rulesVersion: writtenReviewRulesVersion,
              card: reviewScheduler.review(
                questionId,
                card,
                value,
                Option.getOrElse(newerReviewAt, () => answeredAt),
              ),
            }))
          })

          if (Arr.isReadonlyArrayNonEmpty(states)) {
            yield* studyRepository.storeReviewStates(states)
          }

          yield* studyRepository.recordAnswerStatistics(
            Arr.map(evidence, answer => ({
              questionRevisionId: answer.questionRevisionId,
              answerId: answer.answerId,
              isCorrect: answer.isCorrect,
              mode: answer.mode,
              assistance: answer.assistance,
              studyDay: studyDayOf(answer.answeredAt).start,
            })),
          )
        },
      )

      return WrittenReviewService.of({ recordWrittenEvidence })
    }),
  )
}
