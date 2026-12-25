import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import * as ApplicationFixtures from '../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../testing/StudyFixtures.js'
import { ReviewQueueReader } from './ports/ReviewQueueReader.js'
import { StudyMaterialReader } from './ports/StudyMaterialReader.js'
import { StudySessionRepository } from './ports/StudySessionRepository.js'
import * as StartReviewSessionCommand from './StartReviewSessionCommand.js'

const { pathId, userId } = ApplicationFixtures

describe('StartReviewSessionCommand', () => {
  const run = (dueCount: number) => {
    const journal = makeJournal()

    const command = StartReviewSessionCommand.execute({
      userId,
      pathId,
      categoryId: Option.none(),
      questionCount: ApplicationFixtures.count(2),
      questionScope: 'path',
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          ApplicationFixtures.assignedPath,
          ApplicationFixtures.lockingLearner(journal),
          ApplicationFixtures.oralView(journal),
          Layer.mock(ReviewQueueReader)({
            queue: () =>
              Effect.succeed({
                dueCount: ApplicationFixtures.count(dueCount),
                nextDueAt: Option.none(),
              }),
            candidates: () =>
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

  it.effect('creates a review session from the due questions', () =>
    Effect.gen(function* () {
      const { journal, command } = run(5)

      expect(yield* command).toEqual(ApplicationFixtures.storedSession())
      expect(journal.entries).toEqual([
        'begin',
        'lock user',
        'create review',
        'read session',
        'commit',
      ])
    }),
  )

  it.effect.each([0, 1])('refuses two questions when %i are due', dueCount =>
    Effect.gen(function* () {
      const { command } = run(dueCount)

      expect((yield* Effect.flip(command))._tag).toBe('StaleSessionScope')
    }),
  )
})
