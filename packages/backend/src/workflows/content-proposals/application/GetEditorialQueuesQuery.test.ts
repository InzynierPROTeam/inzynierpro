import { expect, it } from '@effect/vitest'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { Effect, Layer } from 'effect'
import { CandidateSourcesService } from '~backend/modules/editorial-work/public.js'
import { ContentProposalLookup } from '~backend/modules/learning-content/public.js'
import { actorId } from '~backend/modules/learning-content/testing/EditingStubs.js'
import { StaffAccess, StaffPermissionMissing } from '~backend/modules/staff/public.js'

import * as GetEditorialQueuesQuery from './GetEditorialQueuesQuery.js'

it.effect('refuses queue counts before reading private material without a content grant', () =>
  Effect.gen(function* () {
    const denied = yield* Effect.flip(GetEditorialQueuesQuery.execute({ actorId, payload: {} }))
    expect(denied._tag).toBe('StaffPermissionMissing')
  }).pipe(
    Effect.provide(
      Layer.mergeAll(
        Layer.mock(StaffAccess)({
          requireContentAccess: () =>
            Effect.fail(new StaffPermissionMissing({ permission: contentEditPermission })),
        }),
        Layer.mock(CandidateSourcesService)({}),
        Layer.mock(ContentProposalLookup)({}),
      ),
    ),
  ),
)
