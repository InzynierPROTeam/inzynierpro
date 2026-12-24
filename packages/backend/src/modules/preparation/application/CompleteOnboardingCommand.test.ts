import { describe, expect, it } from '@effect/vitest'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { Effect, Layer, Option } from 'effect'
import {
  ExamSelection,
  ExamSessionNotSelectable,
  QualificationPaths,
} from '~backend/modules/qualifications/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import * as LearnerFixtures from '../testing/LearnerFixtures.js'
import * as CompleteOnboardingCommand from './CompleteOnboardingCommand.js'
import { AssignmentRepository } from './ports/AssignmentRepository.js'
import { PathReader } from './ports/PathReader.js'
import { StalePathConfiguration, UserPathLimitReached } from './PreparationApplicationErrors.js'

const configuration = {
  specializationId: LearnerFixtures.learnerPath.specialization.id,
  qualificationKindId: LearnerFixtures.learnerPath.qualificationKind.id,
  qualificationScopeId: LearnerFixtures.learnerPath.qualificationScope.id,
  accessScope: 'written' as const,
  examSessionId: ExamSessionId.make(LearnerFixtures.uuid(7)),
  oralExamDate: Option.none(),
}

const setUp = ({
  published = true,
  assigned = Option.none<typeof LearnerFixtures.learnerPath>(),
  count = 0,
  selectable = true,
  unpublishedMeanwhile = false,
} = {}) => {
  const journal = makeJournal()
  let resolutions = 0

  const layer = Layer.mergeAll(
    LearnerFixtures.lockingLearner(journal),
    Layer.mock(QualificationPaths)({
      resolve: () =>
        Effect.sync(() => {
          resolutions += 1

          return published && !(unpublishedMeanwhile && resolutions > 1)
            ? Option.some(LearnerFixtures.learnerPath)
            : Option.none()
        }),
      lockShared: () => journal.note('lock path'),
    }),
    Layer.mock(ExamSelection)({
      lockEligibleSession: () =>
        selectable ? journal.note('lock session') : Effect.fail(new ExamSessionNotSelectable()),
    }),
    Layer.mock(PathReader)({
      find: () => Effect.succeed(assigned),
      count: () => Effect.succeed(count),
    }),
    Layer.mock(AssignmentRepository)({
      add: () => journal.note('add assignment'),
      addGoal: (_userId, _pathId, goal) => journal.note(`add goal ${goal.version}`),
    }),
  )

  const execute = CompleteOnboardingCommand.execute({
    userId: LearnerFixtures.userId,
    configuration,
  }).pipe(Effect.provide(layer))

  return { journal, execute }
}

describe('CompleteOnboardingCommand', () => {
  it.effect('assigns the path with its first goal under the locks', () => {
    const { journal, execute } = setUp({ count: 4 })

    return Effect.gen(function* () {
      expect(yield* execute).toEqual({
        qualificationPathId: LearnerFixtures.learnerPath.id,
        existing: false,
        archived: false,
      })
      expect(journal.entries).toEqual([
        'begin',
        'lock user',
        'lock path',
        'lock session',
        'add assignment',
        'add goal 1',
        'commit',
      ])
    })
  })

  it.effect('returns an archived assignment as it is, whatever the limit', () => {
    const assigned = Option.some({ ...LearnerFixtures.learnerPath, archived: true })
    const { journal, execute } = setUp({ assigned, count: 5, selectable: false })

    return Effect.gen(function* () {
      expect(yield* execute).toEqual({
        qualificationPathId: LearnerFixtures.learnerPath.id,
        existing: true,
        archived: true,
      })
      expect(journal.entries).toEqual(['begin', 'lock user', 'commit'])
    })
  })

  it.effect.each([
    {
      refused: 'an unpublished path',
      options: { published: false },
      error: new StalePathConfiguration(),
    },
    {
      refused: 'a path unpublished while it was being locked',
      options: { unpublishedMeanwhile: true },
      error: new StalePathConfiguration(),
    },
    { refused: 'a sixth path', options: { count: 5 }, error: new UserPathLimitReached() },
    {
      refused: 'a session no longer selectable',
      options: { selectable: false },
      error: new StalePathConfiguration(),
    },
  ])('refuses $refused and writes nothing', ({ options, error }) => {
    const { journal, execute } = setUp(options)

    return Effect.gen(function* () {
      expect(yield* Effect.flip(execute)).toEqual(error)
      expect(journal.entries).not.toContain('add assignment')
      expect(journal.entries.at(-1)).toBe('rollback')
    })
  })
})
