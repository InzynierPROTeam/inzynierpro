import { describe, expect, it } from '@effect/vitest'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer } from 'effect'
import { McpProtocol, McpServer, McpTest } from 'effect/ai'
import { StaffAccess, StaffPermissionMissing } from '~backend/modules/staff/public.js'
import { CurrentStaff } from '~backend/runtime/mcp/CurrentStaff.js'
import { contentAccessRefusal } from '~backend/runtime/mcp/ToolBoundary.js'

import { GuidelinesReader } from '../application/ports/GuidelinesReader.js'
import { guidelinesVersion } from '../testing/GuidelinesSamples.js'
import { GuidelinesToolkit } from './GuidelinesToolkit.js'
import * as GuidelinesTools from './GuidelinesTools.js'

const provided = (access: Effect.Effect<void, StaffPermissionMissing>) =>
  McpServer.middleware<{ provides: CurrentStaff | StaffAccess | GuidelinesReader }>()(effect =>
    effect.pipe(
      Effect.provideService(CurrentStaff, {
        userId: UserId.make('0190a000-0000-7000-8000-000000000001'),
        role: staffRole,
        permissions: [],
      }),
      Effect.provide(
        Layer.merge(
          Layer.mock(StaffAccess)({ requireContentAccess: () => access }),
          Layer.mock(GuidelinesReader)({
            findLatest: kind =>
              kind === 'images'
                ? Effect.succeedSome(guidelinesVersion(2, 'Rysunek.'))
                : Effect.succeedSome(guidelinesVersion(3, 'Pisz po polsku.')),
          }),
        ),
      ),
    ),
  )

const registrations = (access: Effect.Effect<void, StaffPermissionMissing>) =>
  McpServer.toolkit(GuidelinesToolkit).pipe(
    Layer.provide(provided(access).layer),
    Layer.provide(GuidelinesTools.layer),
  )

const read = (access: Effect.Effect<void, StaffPermissionMissing>, kind = 'images') =>
  McpTest.makeClient(registrations(access), { protocols: [McpProtocol.v2025_11_25] }).pipe(
    Effect.flatMap(client => client.callTool({ name: 'read_guidelines', arguments: { kind } })),
  )

describe('GuidelinesTools', () => {
  it.effect('returns the current guidelines as Markdown with their version', () =>
    Effect.gen(function* () {
      const answered = yield* read(Effect.void)

      expect(answered.structuredContent).toEqual({
        guidelines: [
          { kind: 'general', version: 3, markdown: 'Pisz po polsku.' },
          { kind: 'images', version: 2, markdown: 'Rysunek.' },
        ],
      })
    }),
  )

  it.effect('returns general guidelines only once when requested directly', () =>
    Effect.gen(function* () {
      const answered = yield* read(Effect.void, 'general')
      expect(answered.structuredContent).toEqual({
        guidelines: [{ kind: 'general', version: 3, markdown: 'Pisz po polsku.' }],
      })
    }),
  )
  it.effect('refuses an account without a content permission', () =>
    Effect.gen(function* () {
      const answered = yield* read(
        Effect.fail(new StaffPermissionMissing({ permission: contentEditPermission })),
      )

      expect(answered.isError).toBe(true)
      expect(answered.content).toMatchObject([{ text: contentAccessRefusal }])
    }),
  )
})
