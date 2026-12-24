import { describe, expect, it } from '@effect/vitest'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { Effect, Layer, Option } from 'effect'
import {
  ExamSelection,
  ExamSessionNotSelectable,
  QualificationPaths,
} from '~backend/modules/qualifications/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import { StalePathConfiguration } from '../domain/PreparationErrors.js'
import * as LearnerFixtures from '../testing/LearnerFixtures.js'
import * as ChangeGoalCommand from './ChangeGoalCommand.js'
import { AssignmentRepository } from './ports/AssignmentRepository.js'

const { goal } = LearnerFixtures.learnerPath
const nextSession = ExamSessionId.make(LearnerFixtures.uuid(8))

const setUp = (examSessionId: ExamSessionId, selectable = true) => {
  const journal = makeJournal()

  const layer = Layer.mergeAll(
    LearnerFixtures.lockingLearner(journal),
    LearnerFixtures.openPath(journal),
    Layer.mock(QualificationPaths)({ lockShared: () => journal.note('lock path') }),
    Layer.mock(ExamSelection)({
      lockEligibleSession: () =>
        selectable ? journal.note('lock session') : Effect.fail(new ExamSessionNotSelectable()),
    }),
    Layer.mock(AssignmentRepository)({
      addGoal: (_userId, _pathId, added) =>
        journal.note(`add goal ${added.version} ${added.accessScopeAtChange}`),
    }),
  )

  const execute = ChangeGoalCommand.execute({
    userId: LearnerFixtures.userId,
    pathId: LearnerFixtures.pathId,
    change: { examSessionId, oralExamDate: Option.none(), expectedVersion: goal.version },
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
    const { journal, execute } = setUp(nextSession, false)

    return Effect.gen(function* () {
      expect(yield* Effect.flip(execute)).toEqual(new StalePathConfiguration())
      expect(journal.entries.at(-1)).toBe('rollback')
    })
  })
})
