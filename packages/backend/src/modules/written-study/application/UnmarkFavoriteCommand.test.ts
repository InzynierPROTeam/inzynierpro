import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import * as ApplicationFixtures from '../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../testing/StudyFixtures.js'
import { PersonalQuestionRepository } from './ports/PersonalQuestionRepository.js'
import * as UnmarkFavoriteCommand from './UnmarkFavoriteCommand.js'

const { pathId, userId } = ApplicationFixtures

describe('UnmarkFavoriteCommand', () => {
  const questionId = StudyFixtures.questionIdOf(1)
  const command = UnmarkFavoriteCommand.execute({ userId, pathId, questionId })

  const repository = (journal: ReturnType<typeof makeJournal>) =>
    Layer.mock(PersonalQuestionRepository)({
      unmarkFavorite: () => journal.note('unmark favourite'),
    })

  it.effect('unmarks the question even after it left the path', () =>
    Effect.gen(function* () {
      const journal = makeJournal()

      const result = yield* command.pipe(
        Effect.provide(Layer.mergeAll(ApplicationFixtures.assignedPath, repository(journal))),
      )

      expect(result).toEqual({ questionId, isFavorite: false })
      expect(journal.entries).toEqual(['unmark favourite'])
    }),
  )

  it.effect('refuses a path the learner does not have', () =>
    Effect.gen(function* () {
      const journal = makeJournal()

      const error = yield* command.pipe(
        Effect.provide(Layer.mergeAll(ApplicationFixtures.unassignedPath, repository(journal))),
        Effect.flip,
      )

      expect(error._tag).toBe('PathPermissionDenied')
      expect(journal.entries).toEqual([])
    }),
  )
})
