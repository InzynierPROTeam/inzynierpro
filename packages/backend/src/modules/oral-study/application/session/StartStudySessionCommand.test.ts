import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../../testing/StudyFixtures.js'
import { StudyMaterialReader } from '../ports/StudyMaterialReader.js'
import { StudySessionRepository } from '../ports/StudySessionRepository.js'
import * as StartStudySessionCommand from './StartStudySessionCommand.js'

const { pathId, userId } = ApplicationFixtures

describe('StartStudySessionCommand', () => {
  const run = ({
    found = true,
    questionCount = 2,
  }: {
    readonly found?: boolean
    readonly questionCount?: number
  } = {}) => {
    const journal = makeJournal()

    const command = StartStudySessionCommand.execute({
      group: Option.none(),
      userId,
      pathId,
      categoryId: StudyFixtures.categoryId,
      questionCount: ApplicationFixtures.count(questionCount),
      questionScope: 'path',
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          ApplicationFixtures.assignedPath,
          ApplicationFixtures.lockingLearner(journal),
          ApplicationFixtures.oralView(journal),
          Layer.mock(StudyMaterialReader)({
            learningRound: () => Effect.succeed(ApplicationFixtures.roundProgress()),
            category: () =>
              Effect.succeed(
                found ? Option.some(ApplicationFixtures.categoryPool(2, 0)) : Option.none(),
              ),
            sessionCandidates: () =>
              Effect.succeed([ApplicationFixtures.candidate(1), ApplicationFixtures.candidate(2)]),
          }),
          Layer.mock(StudySessionRepository)({
            findUnfinished: () => Effect.succeedNone,
            create: session =>
              Effect.as(
                journal.note(`create ${session.questions.length} at goal ${session.goalVersion}`),
                StudyFixtures.sessionId,
              ),
          }),
        ),
      ),
    )

    return { journal, command }
  }

  it.effect('creates the session under the learner lock', () =>
    Effect.gen(function* () {
      const { journal, command } = run()

      expect(yield* command).toEqual(ApplicationFixtures.storedSession())
      expect(journal.entries).toEqual([
        'begin',
        'lock user',
        'create 2 at goal 3',
        'read session',
        'commit',
      ])
    }),
  )

  it.effect('refuses a category outside the path', () =>
    Effect.gen(function* () {
      const { command } = run({ found: false })

      expect((yield* Effect.flip(command))._tag).toBe('StudyCategoryNotFound')
    }),
  )

  const refusedScopes = [{ name: 'a count the preview does not allow', questionCount: 1 }]

  it.effect.each(refusedScopes)('refuses $name', changes =>
    Effect.gen(function* () {
      const { journal, command } = run(changes)

      expect((yield* Effect.flip(command))._tag).toBe('StaleSessionScope')
      expect(journal.entries).toEqual(['begin', 'lock user', 'rollback'])
    }),
  )
})
