import { describe, expect, it } from '@effect/vitest'
import { staffRole } from '@inzpro/domain/common/role'
import { DateTime, Effect, Layer } from 'effect'
import { McpProtocol, McpServer, McpTest } from 'effect/ai'
import { ChamberProposalWork } from '~backend/modules/editorial-work/public.js'
import { ChamberRecords, ChamberUpdateProposals } from '~backend/modules/qualifications/public.js'
import * as fix from '~backend/modules/qualifications/testing/CatalogueStubs.js'
import * as samples from '~backend/modules/qualifications/testing/ChamberUpdateSamples.js'
import { officeEntry, officeId } from '~backend/modules/qualifications/testing/ContactStubs.js'
import { StaffAccess, StaffChanges, StaffPermissionMissing } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { CurrentStaff } from '~backend/runtime/mcp/CurrentStaff.js'
import { ProposalLimits } from '~backend/runtime/mcp/ProposalLimits.js'
import { refuse, tooManyProposals } from '~backend/runtime/mcp/ToolBoundary.js'

import { chamberProposalWorld } from '../testing/ChamberProposalWorld.js'
import * as ChamberDataMapper from './ChamberDataMapper.js'
import { ChamberDataToolkit } from './ChamberDataToolkit.js'
import * as ChamberDataTools from './ChamberDataTools.js'

const [change] = ChamberDataMapper.toDetails(samples.generalOwner, {
  contacts: {
    offices: [{ ...officeEntry, id: officeId, checkedAt: DateTime.makeUnsafe(0) }],
    websites: [],
  },
  process: { stages: [], dates: [], checklistItems: [] },
  sessions: [],
}).offices

type Provided =
  | CurrentStaff
  | ProposalLimits
  | StaffAccess
  | StaffChanges
  | Transaction
  | ChamberRecords
  | ChamberProposalWork
  | ChamberUpdateProposals

const call = (
  refused: boolean,
  name: string,
  args: { readonly change?: typeof change },
  limited = false,
) => {
  const access = Layer.mock(StaffAccess)({
    require: (_, permission) =>
      refused ? Effect.fail(new StaffPermissionMissing({ permission })) : Effect.void,
  })

  const limits = Layer.mock(ProposalLimits)({
    take: () => (limited ? refuse(tooManyProposals) : Effect.void),
  })

  const services = Layer.mergeAll(chamberProposalWorld().layer, access, limits)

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
    Effect.flatMap(client => client.callTool({ name, arguments: args })),
  )
}

const read = (refused: boolean) => call(refused, 'read_chamber_data', {})

describe('ChamberDataTools', () => {
  it.effect('refuses an account without the chambers permission', () =>
    Effect.gen(function* () {
      const answered = yield* read(true)

      expect(answered.content).toMatchObject([{ text: ChamberDataTools.refusals.permission }])
    }),
  )

  it.effect('refuses a proposal beyond the limit', () =>
    Effect.gen(function* () {
      const answered = yield* call(false, 'propose_chamber_update', { change }, true)

      expect(answered.content).toMatchObject([{ text: tooManyProposals }])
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
