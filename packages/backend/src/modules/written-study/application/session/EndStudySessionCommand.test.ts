import { describe, expect, it } from '@effect/vitest'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { Effect, Layer, Option } from 'effect'
import { LearningRewards, noRewards } from '~backend/modules/gamification/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import type { WrittenStudySession } from '../../domain/session/WrittenStudySession.js'
import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../../testing/StudyFixtures.js'
import { StudySessionRepository } from '../ports/StudySessionRepository.js'
import * as EndStudySessionCommand from './EndStudySessionCommand.js'

const { pathId, userId } = ApplicationFixtures

describe('EndStudySessionCommand', () => {
  const run = (found: Option.Option<WrittenStudySession>) => {
    const journal = makeJournal()

    const command = EndStudySessionCommand.execute({
      userId,
      pathId,
      sessionId: StudyFixtures.sessionId,
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          ApplicationFixtures.assignedPath,
          ApplicationFixtures.lockingLearner(journal),
          ApplicationFixtures.writtenView(journal),
          Layer.mock(StudySessionRepository)({
            find: () => Effect.succeed(found),
            save: () => journal.note('save'),
          }),
          Layer.mock(LearningRewards)({
            record: ({ achievements }) =>
              Effect.as(
                journal.note(`grant ${achievements.map(achievement => achievement._tag).join()}`),
                { earnedXp: LearningXp.make(0), rewards: noRewards },
              ),
          }),
        ),
      ),
    )

    return { journal, command }
  }

  it.effect('ends the session and grants its rewards in the same transaction', () =>
    Effect.gen(function* () {
      const { journal, command } = run(
        Option.some(
          StudyFixtures.studySession([StudyFixtures.answered(1), StudyFixtures.sheetQuestion(2)]),
        ),
      )

      yield* command

      expect(journal.entries).toEqual([
        'begin',
        'lock user',
        'save',
        'grant FinishedSession',
        'read session',
        'commit',
      ])
    }),
  )

  it.effect('changes and grants nothing for an ended session', () =>
    Effect.gen(function* () {
      const { journal, command } = run(
        Option.some(
          StudyFixtures.studySession([StudyFixtures.answered(1)], {
            endedAt: Option.some(StudyFixtures.openedAt),
          }),
        ),
      )

      expect(yield* command).toEqual({
        rewards: noRewards,
        session: ApplicationFixtures.storedSession(),
      })
      expect(journal.entries).toEqual(['begin', 'lock user', 'read session', 'commit'])
    }),
  )

  it.effect('refuses a session the learner does not have', () =>
    Effect.gen(function* () {
      const { command } = run(Option.none())

      expect((yield* Effect.flip(command))._tag).toBe('StudySessionNotFound')
    }),
  )
})
