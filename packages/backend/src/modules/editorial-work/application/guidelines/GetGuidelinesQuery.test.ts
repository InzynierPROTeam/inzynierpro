import { describe, expect, it } from '@effect/vitest'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { GuidelinesVersionNumber } from '@inzpro/domain/modules/guidelines/guidelines'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer, Option } from 'effect'
import { StaffAccess, StaffPermissionMissing } from '~backend/modules/staff/public.js'

import { guidelinesVersion } from '../../testing/GuidelinesSamples.js'
import { GuidelinesVersionNotFound } from '../EditorialWorkApplicationErrors.js'
import { GuidelinesReader } from '../ports/GuidelinesReader.js'
import * as GetGuidelinesQuery from './GetGuidelinesQuery.js'

const reader = UserId.make('0190a000-0000-7000-8000-000000000001')
const outsider = UserId.make('0190a000-0000-7000-8000-000000000002')

const stored = Layer.mergeAll(
  Layer.mock(StaffAccess)({
    requireContentAccess: userId =>
      userId === reader
        ? Effect.void
        : Effect.fail(new StaffPermissionMissing({ permission: contentEditPermission })),
  }),
  Layer.mock(GuidelinesReader)({
    findLatest: () => Effect.succeedSome(guidelinesVersion(4)),
    find: () => Effect.succeedNone,
  }),
)

describe('GetGuidelinesQuery', () => {
  it.effect('reads the latest version when none is named', () =>
    Effect.gen(function* () {
      const version = yield* GetGuidelinesQuery.execute({
        kind: 'general',
        actorId: reader,
        number: Option.none(),
      })

      expect(version.number).toBe(4)
    }).pipe(Effect.provide(stored)),
  )

  it.effect('names a version that does not exist', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        GetGuidelinesQuery.execute({
          kind: 'general',
          actorId: reader,
          number: Option.some(GuidelinesVersionNumber.make(9)),
        }),
      )

      expect(failure).toBeInstanceOf(GuidelinesVersionNotFound)
    }).pipe(Effect.provide(stored)),
  )

  it.effect('refuses anyone without a content permission', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        GetGuidelinesQuery.execute({ kind: 'general', actorId: outsider, number: Option.none() }),
      )

      expect(failure).toBeInstanceOf(StaffPermissionMissing)
    }).pipe(Effect.provide(stored)),
  )
})
