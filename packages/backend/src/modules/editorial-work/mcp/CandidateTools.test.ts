import { expect, it } from '@effect/vitest'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer, type Schema } from 'effect'
import { McpProtocol, McpServer, McpTest } from 'effect/ai'
import { StaffAccess, StaffChanges, StaffPermissionMissing } from '~backend/modules/staff/public.js'
import type { Transaction } from '~backend/runtime/database/Transaction.js'
import { CurrentStaff } from '~backend/runtime/mcp/CurrentStaff.js'
import { ProposalLimits } from '~backend/runtime/mcp/ProposalLimits.js'
import { makeJournal } from '~backend/testing/Journal.js'

import { CandidateIntakeService } from '../application/CandidateIntakeService.js'
import { CandidateRepository } from '../application/ports/CandidateRepository.js'
import { CandidateToolkit } from './CandidateToolkit.js'
import * as CandidateTools from './CandidateTools.js'

const actorId = UserId.make('0190a000-0000-7000-8000-000000000001')

const call = (
  candidates: ReadonlyArray<Schema.JsonObject>,
  access: Effect.Effect<void, StaffPermissionMissing>,
) => {
  const journal = makeJournal()

  const provided = McpServer.middleware<{
    provides: CurrentStaff | StaffAccess | CandidateIntakeService | ProposalLimits | Transaction
  }>()(effect =>
    effect.pipe(
      Effect.provideService(CurrentStaff, { userId: actorId, role: staffRole, permissions: [] }),
      Effect.provide(
        CandidateIntakeService.layer.pipe(
          Layer.provideMerge(
            Layer.mergeAll(
              journal.transaction,
              Layer.mock(StaffAccess)({ require: () => access }),
              Layer.mock(ProposalLimits)({ take: () => Effect.void }),
              Layer.mock(StaffChanges)({
                perform: (_, permission, operation, change) =>
                  journal.note(permission).pipe(
                    Effect.andThen(operation),
                    Effect.tap(result => journal.note(change(result).operation)),
                  ),
              }),
              Layer.mock(CandidateRepository)({
                record: () => journal.note('history'),
                submit: input =>
                  journal.note(input.origin).pipe(
                    Effect.as({
                      batchId: actorId,
                      candidates: [{ id: actorId, batchId: actorId, status: 'new' }],
                    }),
                  ),
              }),
            ),
          ),
        ),
      ),
    ),
  )

  const registrations = McpServer.toolkit(CandidateToolkit).pipe(
    Layer.provide(provided.layer),
    Layer.provide(CandidateTools.layer),
  )

  return McpTest.makeClient(registrations, { protocols: [McpProtocol.v2025_11_25] }).pipe(
    Effect.flatMap(client =>
      client.callTool({ name: 'submit_candidates', arguments: { label: 'Sesja', candidates } }),
    ),
    Effect.map(result => ({ result, entries: journal.entries })),
  )
}

const item = { kind: 'oral', question: 'Test?' }

it.effect('audits a synchronous submission', () =>
  Effect.gen(function* () {
    const { result, entries } = yield* call([item], Effect.void)
    expect(result.structuredContent).toMatchObject({
      batchId: actorId,
      candidates: [{ status: 'new' }],
    })
    expect(entries).toEqual([
      'begin',
      'content:edit',
      'mcp',
      'history',
      'submit_candidates',
      'commit',
    ])
  }),
)

it.effect('reports bad positions without writing or echoing private values', () =>
  Effect.gen(function* () {
    const { result, entries } = yield* call([item, { ...item, externalId: 'private' }], Effect.void)
    expect(result.structuredContent).toEqual({ invalidIndices: [1] })
    expect(entries).toEqual([])
  }),
)

it.effect('requires edit access', () =>
  Effect.gen(function* () {
    const { result, entries } = yield* call(
      [item],
      Effect.fail(new StaffPermissionMissing({ permission: contentEditPermission })),
    )

    expect(result.isError).toBe(true)
    expect(entries).toEqual([])
  }),
)
