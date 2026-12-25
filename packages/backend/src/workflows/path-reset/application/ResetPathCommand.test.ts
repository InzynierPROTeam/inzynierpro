import { describe, expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { UserQualificationPathVersion } from '@inzpro/domain/modules/preparation/user-qualification-path'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Layer } from 'effect'
import { UserLocks } from '~backend/modules/identity/public.js'
import { MockExamAccountData } from '~backend/modules/mock-exams/public.js'
import { OralStudyAccountData } from '~backend/modules/oral-study/public.js'
import {
  PathAssignments,
  PathPermissionDenied,
  PreparationAccess,
  PreparationAccountData,
} from '~backend/modules/preparation/public.js'
import * as LearnerFixtures from '~backend/modules/preparation/testing/LearnerFixtures.js'
import { WrittenStudyAccountData } from '~backend/modules/written-study/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import * as ResetPathCommand from './ResetPathCommand.js'

const userId = UserId.make('0190a000-0000-7000-8000-000000000009')
const pathId = QualificationPathId.make('0190a000-0000-7000-8000-000000000001')
const version = UserQualificationPathVersion.make(2)
const input = { userId, pathId, expectedVersion: version }

const stubs = ({ assigned = true }: { readonly assigned?: boolean } = {}) => {
  const { entries, note, transaction } = makeJournal()
  const resetting = (owner: string) => () => note(`reset ${owner}`)

  const layer = Layer.mergeAll(
    transaction,
    Layer.mock(UserLocks)({ lockUser: () => note('lock account') }),
    Layer.mock(PathAssignments)({
      lockForUpdate: () => note('lock assignment'),
      advanceVersion: () =>
        note('advance version').pipe(Effect.as(UserQualificationPathVersion.make(3))),
    }),
    Layer.mock(PreparationAccess)({
      require: (_, __, options) =>
        note(`require access, archived ${options?.includeArchived}`).pipe(
          Effect.andThen(
            assigned
              ? Effect.succeed({ ...LearnerFixtures.learnerPath, version })
              : Effect.fail(new PathPermissionDenied()),
          ),
        ),
    }),
    Layer.mock(MockExamAccountData)({ resetPath: resetting('mock exams') }),
    Layer.mock(WrittenStudyAccountData)({ resetPath: resetting('written study') }),
    Layer.mock(OralStudyAccountData)({ resetPath: resetting('oral study') }),
    Layer.mock(PreparationAccountData)({ resetPath: resetting('preparation') }),
  )

  return { entries, layer }
}

const locked = ['begin', 'lock account', 'lock assignment', 'require access, archived true']

describe('ResetPathCommand', () => {
  it.effect('locks, resets every owner and advances the version in one transaction', () => {
    const { entries, layer } = stubs()

    return Effect.gen(function* () {
      expect(yield* ResetPathCommand.execute(input)).toEqual({
        qualificationPathId: pathId,
        version: 3,
      })
      expect(entries).toEqual([
        ...locked,
        'reset mock exams',
        'reset written study',
        'reset oral study',
        'reset preparation',
        'advance version',
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('resets nothing when the version is out of date', () => {
    const { entries, layer } = stubs()

    return Effect.gen(function* () {
      const refused = yield* Effect.flip(
        ResetPathCommand.execute({
          ...input,
          expectedVersion: UserQualificationPathVersion.make(1),
        }),
      )

      expect(refused._tag).toBe('StaleUserQualificationPath')
      expect(entries).toEqual([...locked, 'rollback'])
    }).pipe(Effect.provide(layer))
  })

  it.effect('resets nothing on a path the account is not assigned to', () => {
    const { entries, layer } = stubs({ assigned: false })

    return Effect.gen(function* () {
      const refused = yield* Effect.flip(ResetPathCommand.execute(input))

      expect(refused._tag).toBe('PathPermissionDenied')
      expect(entries).toEqual([...locked, 'rollback'])
    }).pipe(Effect.provide(layer))
  })
})
