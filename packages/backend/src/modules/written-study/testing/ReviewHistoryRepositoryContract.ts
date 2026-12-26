import { expect, type Vitest } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'

import { ReviewHistoryRepository } from '../application/ports/ReviewHistoryRepository.js'
import type { AnswerEvidence, WrittenLearner } from '../domain/AnswerEvidence.js'
import * as WrittenReviewPolicy from '../domain/WrittenReviewPolicy.js'
import * as StudyFixtures from './StudyFixtures.js'

export type Given = {
  readonly learner: WrittenLearner
  readonly evidence: AnswerEvidence
}

const stranger = UserId.make(StudyFixtures.uuid(999))
const elsewhere = QualificationPathId.make(StudyFixtures.uuid(998))
const unasked = WrittenQuestionId.make(StudyFixtures.uuid(997))

export type Neighbours = {
  readonly sameLearnerElsewhere: Given
  readonly otherLearnerHere: Given
}

export const reviewHistoryRepositoryContract = <Sheet extends Given, E, R>(
  it: Vitest.MethodsNonLive<R | ReviewHistoryRepository>,
  given: Effect.Effect<Sheet, E, R | ReviewHistoryRepository>,
  neighboursOf: (given: Sheet) => Effect.Effect<Neighbours, E, R | ReviewHistoryRepository>,
  changeContent: (given: Sheet) => Effect.Effect<void, E, R | ReviewHistoryRepository>,
) => {
  const record = Effect.fnUntraced(function* ({ learner, evidence }: Given) {
    const reviewHistoryRepository = yield* ReviewHistoryRepository
    const { userId, qualificationPathId: pathId } = learner
    const { questionId } = evidence

    const eventIds = yield* reviewHistoryRepository.addEvents(
      learner,
      [evidence],
      WrittenReviewPolicy.writtenReviewRulesVersion,
    )

    const state = {
      userId,
      qualificationPathId: pathId,
      questionId,
      substantiveRevisionId: evidence.questionRevisionId,
      rulesVersion: WrittenReviewPolicy.writtenReviewRulesVersion,
      card: {
        dueAt: DateTime.add(evidence.answeredAt, { days: 1 }),
        lastReviewAt: Option.some(evidence.answeredAt),
        stability: 1,
        stabilityFast: 1,
        difficulty: 5,
        state: 1 as const,
        scheduleStatus: 'learning' as const,
        reps: 1,
        lapses: 0,
        scheduledDays: 1,
        learningStep: 0,
      },
    }

    const eventId = eventIds.get(questionId)!

    return { reviewHistoryRepository, userId, pathId, questionId, evidence, state, eventId }
  })

  const answered = Effect.flatMap(given, record)

  it.effect('keeps the answers of a learner for the questions asked about', () =>
    Effect.gen(function* () {
      const { reviewHistoryRepository, userId, pathId, questionId, evidence, eventId } =
        yield* answered

      expect(yield* reviewHistoryRepository.events(userId, pathId, [questionId])).toEqual([
        {
          id: eventId,
          questionId,
          substantiveRevisionId: evidence.questionRevisionId,
          answeredAt: evidence.answeredAt,
          isCorrect: evidence.isCorrect,
          assistance: evidence.assistance,
        },
      ])
      expect(
        yield* Effect.all([
          reviewHistoryRepository.events(stranger, pathId, [questionId]),
          reviewHistoryRepository.events(userId, elsewhere, [questionId]),
          reviewHistoryRepository.events(userId, pathId, [unasked]),
        ]),
      ).toEqual([[], [], []])
    }),
  )

  it.effect('answers with the card stored last for each question of the learner', () =>
    Effect.gen(function* () {
      const { reviewHistoryRepository, userId, pathId, questionId, state } = yield* answered
      const rated = { ...state.card, reps: 2 }

      expect(yield* reviewHistoryRepository.cards(userId, pathId, [questionId])).toEqual(new Map())

      yield* reviewHistoryRepository.storeStates([state])
      yield* reviewHistoryRepository.storeStates([{ ...state, card: rated }])

      expect(yield* reviewHistoryRepository.cards(userId, pathId, [questionId])).toEqual(
        new Map([[questionId, rated]]),
      )
      expect(
        yield* Effect.all([
          reviewHistoryRepository.cards(stranger, pathId, [questionId]),
          reviewHistoryRepository.cards(userId, elsewhere, [questionId]),
          reviewHistoryRepository.cards(userId, pathId, [unasked]),
        ]),
      ).toEqual([new Map(), new Map(), new Map()])
    }),
  )

  it.effect('answers with no card rated on content that changed since', () =>
    Effect.gen(function* () {
      const sheet = yield* given
      const { reviewHistoryRepository, userId, pathId, questionId, state } = yield* record(sheet)

      yield* reviewHistoryRepository.storeStates([state])
      yield* changeContent(sheet)

      expect(yield* reviewHistoryRepository.cards(userId, pathId, [questionId])).toEqual(new Map())
    }),
  )

  it.effect('forgets the answers and cards of one learner on one path', () =>
    Effect.gen(function* () {
      const sheet = yield* given
      const { sameLearnerElsewhere, otherLearnerHere } = yield* neighboursOf(sheet)
      const forgotten = yield* record(sheet)
      const kept = [yield* record(sameLearnerElsewhere), yield* record(otherLearnerHere)]
      const { reviewHistoryRepository, userId, pathId, questionId } = forgotten

      for (const { state } of [forgotten, ...kept]) {
        yield* reviewHistoryRepository.storeStates([state])
      }

      yield* reviewHistoryRepository.deletePath(userId, pathId)

      expect(yield* reviewHistoryRepository.events(userId, pathId, [questionId])).toEqual([])
      expect(yield* reviewHistoryRepository.cards(userId, pathId, [questionId])).toEqual(new Map())

      for (const other of kept) {
        expect(
          yield* reviewHistoryRepository.events(other.userId, other.pathId, [other.questionId]),
        ).toMatchObject([{ id: other.eventId }])
        expect(
          yield* reviewHistoryRepository.cards(other.userId, other.pathId, [other.questionId]),
        ).toEqual(new Map([[other.questionId, other.state.card]]))
      }
    }),
  )

  it.effect('tells the substantive content of an answered revision', () =>
    Effect.gen(function* () {
      const reviewHistoryRepository = yield* ReviewHistoryRepository
      const { questionRevisionId } = (yield* given).evidence

      expect(yield* reviewHistoryRepository.contents([questionRevisionId])).toEqual([
        {
          questionRevisionId,
          substantiveRevisionId: questionRevisionId,
          currentSubstantiveRevisionId: questionRevisionId,
        },
      ])
    }),
  )
}
