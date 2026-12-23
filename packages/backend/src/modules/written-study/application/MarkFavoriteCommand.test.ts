import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import * as ApplicationFixtures from '../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../testing/StudyFixtures.js'
import * as MarkFavoriteCommand from './MarkFavoriteCommand.js'
import { PersonalQuestionRepository } from './ports/PersonalQuestionRepository.js'
import { StudyMaterialReader } from './ports/StudyMaterialReader.js'

const { pathId, userId } = ApplicationFixtures

describe('MarkFavoriteCommand', () => {
  const questionId = StudyFixtures.questionIdOf(1)

  const run = (onPath: boolean) => {
    const journal = makeJournal()

    const command = MarkFavoriteCommand.execute({ userId, pathId, questionId }).pipe(
      Effect.provide(
        Layer.mergeAll(
          ApplicationFixtures.assignedPath,
          Layer.mock(StudyMaterialReader)({ isPathQuestion: () => Effect.succeed(onPath) }),
          Layer.mock(PersonalQuestionRepository)({
            markFavorite: () => journal.note('mark favourite'),
          }),
        ),
      ),
    )

    return { journal, command }
  }

  it.effect('marks a question of the path', () =>
    Effect.gen(function* () {
      const { journal, command } = run(true)

      expect(yield* command).toEqual({ questionId, isFavorite: true })
      expect(journal.entries).toEqual(['mark favourite'])
    }),
  )

  it.effect('refuses a question outside the path and marks nothing', () =>
    Effect.gen(function* () {
      const { journal, command } = run(false)

      expect((yield* Effect.flip(command))._tag).toBe('QuestionNotOnPath')
      expect(journal.entries).toEqual([])
    }),
  )
})
