import { describe, expect, it } from '@effect/vitest'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer } from 'effect'
import { StaffAccess, StaffPermissionMissing } from '~backend/modules/staff/public.js'

import * as CandidateQueue from './CandidateQueue.js'
import { CandidateReader } from './ports/CandidateReader.js'
import { CandidateRepository } from './ports/CandidateRepository.js'

const outsider = UserId.make('0190a000-0000-7000-8000-000000000002')

const refusing = Layer.mergeAll(
  Layer.mock(CandidateRepository)({}),
  Layer.mock(StaffAccess)({
    require: () => Effect.fail(new StaffPermissionMissing({ permission: contentEditPermission })),
  }),
  Layer.mock(CandidateReader)({}),
)

describe('CandidateQueue', () => {
  it.effect('refuses anyone without a content permission before reading', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(CandidateQueue.list(outsider, {}))

      expect(failure).toBeInstanceOf(StaffPermissionMissing)
    }).pipe(Effect.provide(refusing)),
  )
})
