import { describe, expect, it } from '@effect/vitest'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { DateTime, Effect, Layer, Option } from 'effect'
import {
  ExamSelection,
  ExamSessionNotSelectable,
  QualificationPaths,
} from '~backend/modules/qualifications/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import * as LearnerFixtures from '../testing/LearnerFixtures.js'
import * as ChangeGoalCommand from './ChangeGoalCommand.js'
import { AssignmentRepository } from './ports/AssignmentRepository.js'
import { PathReader } from './ports/PathReader.js'
import { StalePathConfiguration } from './PreparationApplicationErrors.js'

const { goal } = LearnerFixtures.learnerPath
const nextSession = ExamSessionId.make(LearnerFixtures.uuid(8))

const oralExamDate = Option.some(DateTime.makeUnsafe('2027-06-10T09:00:00.000Z'))
const sentVersion = UserExamGoalVersion.make(2)

const setUp = (
  examSessionId: ExamSessionId,
  { selectable = true, date = Option.none<DateTime.Utc>(), expectedVersion = goal.version } = {},
) => {
  const journal = makeJournal()

  const layer = Layer.mergeAll(
    LearnerFixtures.lockingLearner(journal),
    LearnerFixtures.openPath(journal),
    Layer.mock(QualificationPaths)({ lockShared: () => journal.note('lock path') }),
    Layer.mock(ExamSelection)({
      lockEligibleSession: () =>
        selectable ? journal.note('lock session') : Effect.fail(new ExamSessionNotSelectable()),
    }),
    Layer.mock(PathReader)({
      findGoal: () =>
        journal.note('read previous goal').pipe(
          Effect.as(
            Option.some({
              ...goal,
              version: sentVersion,
              examSessionId: nextSession,
              oralExamDate,
            }),
          ),
        ),
    }),
    Layer.mock(AssignmentRepository)({
      addGoal: (_userId, _pathId, added) =>
        journal.note(`add goal ${added.version} ${added.accessScopeAtChange}`),
    }),
  )

  const execute = ChangeGoalCommand.execute({
    userId: LearnerFixtures.userId,
    pathId: LearnerFixtures.pathId,
    change: { examSessionId, oralExamDate: date, expectedVersion },
  }).pipe(Effect.provide(layer))

  return { journal, execute }
}

describe('ChangeGoalCommand', () => {
  it.effect('writes nothing for the current goal', () => {
    const { journal, execute } = setUp(goal.examSessionId)

    return Effect.gen(function* () {
      yield* execute
      expect(journal.entries).toEqual(['begin', 'lock user', 'read path', 'commit'])
    })
  })

  it.effect('writes nothing for a repeated move to the current session', () => {
    const { journal, execute } = setUp(goal.examSessionId, {
      date: oralExamDate,
      expectedVersion: sentVersion,
    })

    return Effect.gen(function* () {
      yield* execute
      expect(journal.entries).toEqual([
        'begin',
        'lock user',
        'read path',
        'read previous goal',
        'commit',
      ])
    })
  })

  it.effect('appends a goal with the scope of the path after locking the new session', () => {
    const { journal, execute } = setUp(nextSession)

    return Effect.gen(function* () {
      expect(yield* execute).toEqual({
        qualificationPathId: LearnerFixtures.pathId,
        existing: true,
        archived: false,
      })
      expect(journal.entries).toEqual([
        'begin',
        'lock user',
        'read path',
        'lock path',
        'lock session',
        'add goal 4 written',
        'commit',
      ])
    })
  })

  it.effect('refuses a session that cannot be chosen', () => {
    const { journal, execute } = setUp(nextSession, { selectable: false })

    return Effect.gen(function* () {
      expect(yield* Effect.flip(execute)).toEqual(new StalePathConfiguration())
      expect(journal.entries.at(-1)).toBe('rollback')
    })
  })
})
