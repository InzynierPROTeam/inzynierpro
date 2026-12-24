import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { DailyPlans } from '~backend/modules/learning/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import * as ApplicationFixtures from '../testing/ApplicationFixtures.js'
import { PersonalQuestionRepository } from './ports/PersonalQuestionRepository.js'
import { ReviewHistoryRepository } from './ports/ReviewHistoryRepository.js'
import { StudyProgressRepository } from './ports/StudyProgressRepository.js'
import { StudySessionRepository } from './ports/StudySessionRepository.js'
import { WrittenStudyAccountData } from './WrittenStudyAccountData.js'

const { pathId, userId } = ApplicationFixtures

describe('WrittenStudyAccountData', () => {
  const run = <A, E>(
    operation: (data: WrittenStudyAccountData['Service']) => Effect.Effect<A, E>,
  ) => {
    const journal = makeJournal()

    const stores = Layer.mergeAll(
      Layer.mock(PersonalQuestionRepository)({
        deleteAccount: () => journal.note('favourites and notes'),
      }),
      Layer.mock(ReviewHistoryRepository)({ deletePath: () => journal.note('review history') }),
      Layer.mock(StudySessionRepository)({ deletePath: () => journal.note('sessions') }),
      Layer.mock(StudyProgressRepository)({ deletePath: () => journal.note('progress') }),
      Layer.mock(DailyPlans)({ reset: ({ part }) => journal.note(`${part} daily plan`) }),
    )

    const effect = WrittenStudyAccountData.use(operation).pipe(
      Effect.provide(WrittenStudyAccountData.layer.pipe(Layer.provide(stores))),
    )

    return { journal, effect }
  }

  it.effect('forgets the favourites and notes of a deleted account', () =>
    Effect.gen(function* () {
      const { journal, effect } = run(data => data.forgetAccount(userId))

      yield* effect

      expect(journal.entries).toEqual(['favourites and notes'])
    }),
  )

  it.effect('resets the written progress of a path and keeps favourites and notes', () =>
    Effect.gen(function* () {
      const { journal, effect } = run(data => data.resetPath(userId, pathId))

      yield* effect

      expect(journal.entries).toEqual([
        'review history',
        'sessions',
        'progress',
        'written daily plan',
      ])
    }),
  )
})
