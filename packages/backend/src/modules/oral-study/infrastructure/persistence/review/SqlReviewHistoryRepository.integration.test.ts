import { expect } from '@effect/vitest'
import { Effect, Option } from 'effect'
import { examRuntime } from '~backend/testing/ExamContent.js'
import {
  addOralExamCheck,
  publishOralExamRevision,
  shareOralExamQuestion,
} from '~backend/testing/OralExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { ReviewHistoryRepository } from '../../../application/ports/ReviewHistoryRepository.js'
import { reviewStateOf } from '../../../testing/OralStudyStatements.js'
import { quizzed, studyLearner, studyNeighbours } from '../../../testing/StudyLearner.js'

integration('SqlReviewHistoryRepository', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('stores evidence and review states and deletes them with the path', () =>
      Effect.gen(function* () {
        const { learner, pathId, categoryId, questions } = yield* studyLearner(1)
        const reviewHistoryRepository = yield* ReviewHistoryRepository
        const userId = learner.userId
        const { id: questionId, revisionId } = questions[0]!
        const { id: sessionId } = yield* learner.start(categoryId)

        yield* learner.assess(sessionId, 1, 'medium')

        const events = reviewHistoryRepository.events(userId, pathId, [questionId])

        expect(yield* events).toMatchObject([
          {
            substantiveRevisionId: revisionId,
            selfAssessment: Option.some('medium'),
            isCorrect: Option.none(),
          },
        ])

        const stored = Option.getOrThrow(yield* reviewStateOf(userId, pathId, questionId))

        expect(stored).not.toBeUndefined()

        const revised = yield* publishOralExamRevision(questionId)

        expect(yield* reviewHistoryRepository.contents([revisionId])).toEqual([
          {
            oralRevisionId: revisionId,
            substantiveRevisionId: revisionId,
            currentSubstantiveRevisionId: revised.revisionId,
          },
        ])

        yield* reviewHistoryRepository.deletePath(userId, pathId)

        expect(yield* events).toEqual([])
        expect(yield* reviewStateOf(userId, pathId, questionId)).toEqual(Option.none())
      }),
    )

    it.effect('reads the evidence of one path and deletes only that', () =>
      Effect.gen(function* () {
        const { mine, myOtherPath, stranger } = yield* studyNeighbours(1)
        const reviewHistoryRepository = yield* ReviewHistoryRepository
        const question = { id: mine.questions[0]!.id, categoryId: mine.categoryId }

        yield* addOralExamCheck(mine.questions[0]!)
        yield* shareOralExamQuestion(myOtherPath.pathId, question)

        const shared = { ...mine, pathId: myOtherPath.pathId }

        for (const neighbour of [mine, shared, stranger]) {
          yield* quizzed(neighbour, false)
        }

        const evidenceOf = ({ userId, pathId }: typeof mine) =>
          Effect.all({
            events: reviewHistoryRepository.events(userId, pathId, [question.id]),
            state: Effect.map(reviewStateOf(userId, pathId, question.id), Option.isSome),
          })

        const stored = yield* evidenceOf(mine)

        expect(stored.events).toHaveLength(2)
        expect(stored.events.map(event => event.isCorrect)).toContainEqual(Option.some(false))

        yield* reviewHistoryRepository.deletePath(mine.userId, mine.pathId)

        const deleted = yield* evidenceOf(mine)

        expect(deleted.state).toBe(false)
        expect(deleted.events.map(event => event.selfAssessment)).not.toContainEqual(
          Option.some('easy'),
        )

        for (const kept of [shared, stranger]) {
          const evidence = yield* evidenceOf(kept)

          expect(evidence.events).toHaveLength(2)
          expect(evidence.state).toBe(true)
        }
      }),
    )
  })
})
