import { expect, it } from '@effect/vitest'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer, Option, type Schema } from 'effect'
import { McpProtocol, McpServer, McpTest } from 'effect/ai'
import { StaffAccess, StaffChanges, StaffPermissionMissing } from '~backend/modules/staff/public.js'
import type { Transaction } from '~backend/runtime/database/Transaction.js'
import { CurrentStaff } from '~backend/runtime/mcp/CurrentStaff.js'
import { ProposalLimits } from '~backend/runtime/mcp/ProposalLimits.js'
import { FileStorage } from '~backend/runtime/storage/FileStorage.js'
import { makeJournal } from '~backend/testing/Journal.js'

import { CandidateEditingService } from '../application/CandidateEditingService.js'
import { CandidateIntakeService } from '../application/CandidateIntakeService.js'
import { CandidateReader } from '../application/ports/CandidateReader.js'
import { CandidateRepository } from '../application/ports/CandidateRepository.js'
import { CandidateToolkit } from './CandidateToolkit.js'
import * as CandidateTools from './CandidateTools.js'

const actorId = UserId.make('0190a000-0000-7000-8000-000000000001')

const call = (
  candidates: ReadonlyArray<Schema.JsonObject>,
  access: Effect.Effect<void, StaffPermissionMissing>,
  request: { name: string; arguments: Schema.JsonObject } = {
    name: 'submit_candidates',
    arguments: { label: 'Sesja', candidates },
  },
) => {
  const journal = makeJournal()

  const provided = McpServer.middleware<{
    provides:
      | FileStorage
      | CandidateEditingService
      | CandidateReader
      | CandidateRepository
      | StaffChanges
      | CurrentStaff
      | StaffAccess
      | CandidateIntakeService
      | ProposalLimits
      | Transaction
  }>()(effect =>
    effect.pipe(
      Effect.provideService(CurrentStaff, { userId: actorId, role: staffRole, permissions: [] }),
      Effect.provide(
        Layer.merge(CandidateEditingService.layer, CandidateIntakeService.layer).pipe(
          Layer.provideMerge(
            Layer.mergeAll(
              journal.transaction,
              Layer.mock(FileStorage)({}),
              Layer.mock(CandidateReader)({
                matches: () => Effect.succeed([]),
                find: () =>
                  Effect.succeedSome({
                    id: actorId,
                    batchId: actorId,
                    status: 'new',
                    origin: 'manual',
                    label: 'Test',
                    kind: 'oral',
                    question: 'Test?',
                    metadata: { answer: 'Answer', note: 'private note' },
                    images: [],
                    links: [],
                    claimedBy: Option.none(),
                    claimExpiresAt: Option.none(),
                  }),
              }),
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
                decide: () => Effect.succeed(true),
                expire: () => Effect.void,
                claim: (_, filters) => journal.note(String(filters.limit)).pipe(Effect.as([])),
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
    Effect.flatMap(client => client.callTool(request)),
    Effect.map(result => ({ result, entries: journal.entries })),
  )
}

it.effect('routes a blocked claim to needs_review with its reason', () =>
  Effect.gen(function* () {
    const { result } = yield* call([], Effect.void, {
      name: 'resolve_candidate',
      arguments: {
        id: actorId,
        decision: { status: 'needs_review', note: 'Ambiguous source edition' },
      },
    })

    expect(result.structuredContent).toEqual({ id: actorId, status: 'needs_review' })
  }),
)

it.effect('claims five by default', () =>
  Effect.gen(function* () {
    const { result, entries } = yield* call([], Effect.void, {
      name: 'next_candidates',
      arguments: {},
    })

    expect(result.structuredContent).toEqual({ candidates: [] })
    expect(entries).toContain('5')
  }),
)

it.effect('rejects invalid rejection reasons before writing', () =>
  Effect.gen(function* () {
    const { result, entries } = yield* call([], Effect.void, {
      name: 'resolve_candidate',
      arguments: { id: actorId, decision: { status: 'rejected', reason: 'same_text' } },
    })

    expect(result.isError).toBe(true)
    expect(entries).toEqual([])
  }),
)

it.effect('reads private candidate context without returning internal notes', () =>
  Effect.gen(function* () {
    const { result } = yield* call([], Effect.void, {
      name: 'read_candidate',
      arguments: { id: actorId },
    })

    expect(result.structuredContent).toMatchObject({
      question: 'Test?',
      metadata: { answer: 'Answer' },
      matches: [],
    })
    expect(JSON.stringify(result)).not.toContain('private note')
  }),
)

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
