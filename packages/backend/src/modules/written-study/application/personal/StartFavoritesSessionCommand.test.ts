import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../../testing/StudyFixtures.js'
import { PersonalQuestionReader } from '../ports/PersonalQuestionReader.js'
import { StudyMaterialReader } from '../ports/StudyMaterialReader.js'
import { StudySessionRepository } from '../ports/StudySessionRepository.js'
import * as StartFavoritesSessionCommand from './StartFavoritesSessionCommand.js'

const { pathId, userId } = ApplicationFixtures

describe('StartFavoritesSessionCommand', () => {
  const run = (favoriteCount: number) => {
    const journal = makeJournal()

    const command = StartFavoritesSessionCommand.execute({
      userId,
      pathId,
      documentId: Option.none(),
      questionCount: ApplicationFixtures.count(2),
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          ApplicationFixtures.assignedPath,
          ApplicationFixtures.lockingLearner(journal),
          ApplicationFixtures.writtenView(journal),
          Layer.mock(PersonalQuestionReader)({
            favoriteCount: () => Effect.succeed(ApplicationFixtures.count(favoriteCount)),
            favoriteCandidates: () =>
              Effect.succeed([ApplicationFixtures.candidate(1), ApplicationFixtures.candidate(2)]),
          }),
          Layer.mock(StudyMaterialReader)({}),
          Layer.mock(StudySessionRepository)({
            findUnfinished: () => Effect.succeedNone,
            create: ({ kind }) =>
              Effect.as(journal.note(`create ${kind}`), StudyFixtures.sessionId),
          }),
        ),
      ),
    )

    return { journal, command }
  }

  it.effect('creates a favourites session', () =>
    Effect.gen(function* () {
      const { journal, command } = run(2)

      expect(yield* command).toEqual(ApplicationFixtures.storedSession())
      expect(journal.entries).toEqual([
        'begin',
        'lock user',
        'create favourites',
        'read session',
        'commit',
      ])
    }),
  )

  it.effect.each([0, 3])('refuses two questions when %i are marked', favoriteCount =>
    Effect.gen(function* () {
      const { command } = run(favoriteCount)

      expect((yield* Effect.flip(command))._tag).toBe('StaleSessionScope')
    }),
  )
})
