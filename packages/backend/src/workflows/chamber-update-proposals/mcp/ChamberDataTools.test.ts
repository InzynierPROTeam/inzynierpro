import { describe, expect, it } from '@effect/vitest'
import { staffRole } from '@inzpro/domain/common/role'
import { Effect, Layer } from 'effect'
import { McpProtocol, McpServer, McpTest } from 'effect/ai'
import { ChamberProposalWork } from '~backend/modules/editorial-work/public.js'
import { ChamberRecords, ChamberUpdateProposals } from '~backend/modules/qualifications/public.js'
import * as fix from '~backend/modules/qualifications/testing/CatalogueStubs.js'
import { StaffAccess, StaffChanges, StaffPermissionMissing } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { CurrentStaff } from '~backend/runtime/mcp/CurrentStaff.js'

import { chamberProposalWorld } from '../testing/ChamberProposalWorld.js'
import { ChamberDataToolkit } from './ChamberDataToolkit.js'
import * as ChamberDataTools from './ChamberDataTools.js'

type Provided =
  | CurrentStaff
  | StaffAccess
  | StaffChanges
  | Transaction
  | ChamberRecords
  | ChamberProposalWork
  | ChamberUpdateProposals

const read = (refused: boolean) => {
  const access = Layer.mock(StaffAccess)({
    require: (_, permission) =>
      refused ? Effect.fail(new StaffPermissionMissing({ permission })) : Effect.void,
  })

  const services = Layer.merge(chamberProposalWorld().layer, access)

  const provided = McpServer.middleware<{ provides: Provided }>()(effect =>
    effect.pipe(
      Effect.provideService(CurrentStaff, {
        userId: fix.actorId,
        role: staffRole,
        permissions: [],
      }),
      Effect.provide(services),
    ),
  )

  const registrations = McpServer.toolkit(ChamberDataToolkit).pipe(
    Layer.provide(provided.layer),
    Layer.provide(ChamberDataTools.layer),
  )

  return McpTest.makeClient(registrations, { protocols: [McpProtocol.v2025_11_25] }).pipe(
    Effect.flatMap(client => client.callTool({ name: 'read_chamber_data', arguments: {} })),
  )
}

describe('ChamberDataTools', () => {
  it.effect('refuses an account without the chambers permission', () =>
    Effect.gen(function* () {
      const answered = yield* read(true)

      expect(answered.content).toMatchObject([{ text: ChamberDataTools.refusals.permission }])
    }),
  )

  it.effect('lists the chambers', () =>
    Effect.gen(function* () {
      const answered = yield* read(false)

      expect(answered.structuredContent).toMatchObject({
        chambers: [{ kind: 'general', shortName: 'PIIB' }],
      })
    }),
  )
})
