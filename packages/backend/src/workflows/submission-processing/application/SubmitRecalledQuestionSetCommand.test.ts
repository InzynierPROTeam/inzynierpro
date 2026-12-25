import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { WorkIntake } from '~backend/modules/editorial-work/public.js'
import { UserLocks } from '~backend/modules/identity/public.js'
import { PathPermissionDenied, PreparationAccess } from '~backend/modules/preparation/public.js'
import { ExamCalendar } from '~backend/modules/qualifications/public.js'
import { SubmissionIntake } from '~backend/modules/submissions/public.js'
import {
  examSession,
  learnerPath,
  pathId,
  recalledSet,
  sentSet,
  userId,
} from '~backend/modules/submissions/testing/SubmissionSamples.js'
import { makeJournal } from '~backend/testing/Journal.js'

import * as SubmitRecalledQuestionSetCommand from './SubmitRecalledQuestionSetCommand.js'

type Options = {
  readonly isNew?: boolean
  readonly onPath?: boolean
  readonly hasAccess?: boolean
}

const reported = { set: recalledSet, examSession, districtChamber: Option.none() }

const submit = ({ isNew = true, onPath = true, hasAccess = true }: Options = {}) => {
  const { entries, note, transaction } = makeJournal()

  const effect = SubmitRecalledQuestionSetCommand.execute({ userId, pathId, set: sentSet }).pipe(
    Effect.provide(
      Layer.mergeAll(
        transaction,
        Layer.mock(ExamCalendar)({ isSessionOnPath: () => Effect.succeed(onPath) }),
        Layer.mock(UserLocks)({ lockUser: () => note('lock user') }),
        Layer.mock(PreparationAccess)({
          require: () =>
            note('require access').pipe(
              Effect.andThen(
                hasAccess ? Effect.succeed(learnerPath) : Effect.fail(new PathPermissionDenied()),
              ),
            ),
        }),
        Layer.mock(SubmissionIntake)({
          receiveRecalledSet: () => note('receive').pipe(Effect.as({ reported, isNew })),
        }),
        Layer.mock(WorkIntake)({ openRecalledQuestions: () => note('open issue') }),
      ),
    ),
    Effect.mapError(({ _tag }) => _tag),
  )

  return { entries, effect }
}

describe('SubmitRecalledQuestionSetCommand', () => {
  it.effect('checks access under the user lock and opens the work with a new set', () =>
    Effect.gen(function* () {
      const { entries, effect } = submit()

      yield* effect

      expect(entries).toEqual([
        'begin',
        'lock user',
        'require access',
        'receive',
        'open issue',
        'commit',
      ])
    }),
  )

  it.effect('opens nothing for a set sent again', () =>
    Effect.gen(function* () {
      const { entries, effect } = submit({ isNew: false })

      yield* effect

      expect(entries).not.toContain('open issue')
    }),
  )

  it.effect('stores nothing for someone who lost access, or for another exam calendar', () =>
    Effect.gen(function* () {
      const lost = submit({ hasAccess: false })

      expect(yield* Effect.flip(lost.effect)).toBe('PathPermissionDenied')
      expect(lost.entries).toEqual(['begin', 'lock user', 'require access', 'rollback'])

      const elsewhere = submit({ onPath: false })

      expect(yield* Effect.flip(elsewhere.effect)).toBe('RecalledQuestionSetContextInvalid')
      expect(elsewhere.entries).toEqual(['begin', 'lock user', 'require access', 'rollback'])

      const neither = submit({ hasAccess: false, onPath: false })

      expect(yield* Effect.flip(neither.effect)).toBe('PathPermissionDenied')
    }),
  )
})
