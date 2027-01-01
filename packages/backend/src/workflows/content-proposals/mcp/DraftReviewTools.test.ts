import { describe, expect, it } from '@effect/vitest'
import { contentEditPermission, contentVerifyPermission } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { GuidelinesVersionNumber } from '@inzpro/domain/modules/guidelines/guidelines'
import { OauthClientKey } from '@inzpro/domain/modules/identity/connected-app'
import { Effect, Layer } from 'effect'
import { McpProtocol, McpServer, McpTest } from 'effect/ai'
import { GuidelinesVersions } from '~backend/modules/editorial-work/public.js'
import { DraftReviewService } from '~backend/modules/learning-content/public.js'
import * as fix from '~backend/modules/learning-content/testing/EditingStubs.js'
import { StaffChanges, StaffAccess, StaffPermissionMissing } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { CurrentStaff } from '~backend/runtime/mcp/CurrentStaff.js'

import { DraftReviewToolkit } from './DraftReviewToolkit.js'
import * as DraftReviewTools from './DraftReviewTools.js'

const services = Layer.mergeAll(
  Layer.mock(StaffAccess)({
    require: (_, permission) => Effect.fail(new StaffPermissionMissing({ permission })),
  }),
  Layer.mock(DraftReviewService)({}),
  Layer.mock(Transaction)({}),
  Layer.mock(StaffChanges)({}),
  Layer.mock(GuidelinesVersions)({}),
)

const provided = McpServer.middleware<{
  provides:
    | CurrentStaff
    | StaffChanges
    | StaffAccess
    | Transaction
    | DraftReviewService
    | GuidelinesVersions
}>()(effect =>
  effect.pipe(
    Effect.provideService(CurrentStaff, {
      userId: fix.actorId,
      clientId: OauthClientKey.make('client'),
      role: staffRole,
      permissions: [],
    }),
    Effect.provide(services),
  ),
)

const registrations = McpServer.toolkit(DraftReviewToolkit).pipe(
  Layer.provide(provided.layer),
  Layer.provide(DraftReviewTools.layer),
)

describe('draft review grants', () => {
  it.effect('checks the grant of each queue and decision before accessing a draft', () =>
    Effect.gen(function* () {
      const client = yield* McpTest.makeClient(registrations, {
        protocols: [McpProtocol.v2025_11_25],
      })

      const target = {
        questionId: fix.writtenId,
        revisionId: fix.writtenDraftId,
        kind: 'written_question',
        version: fix.version,
        guidelinesVersions: [{ kind: 'general', version: GuidelinesVersionNumber.make(1) }],
      } as const

      expect(
        (yield* client.callTool({
          name: 'correct_draft',
          arguments: { ...target, body: 'Corrected', references: [] },
        })).content,
      ).toMatchObject([{ text: `Missing ${contentEditPermission} permission.` }])

      expect(
        (yield* client.callTool({
          name: 'request_image',
          arguments: {
            questionId: fix.writtenId,
            field: 'explanation',
            placement: 'end',
            kind: 'illustration',
            description: 'Stairs',
            reason: 'spatial',
            prompt: 'Draw stairs',
          },
        })).content,
      ).toMatchObject([{ text: `Missing ${contentEditPermission} permission.` }])
      expect(
        (yield* client.callTool({
          name: 'review_image_request',
          arguments: {
            id: fix.writtenDraftId,
            status: 'confirmed',
            reason: 'Useful',
          },
        })).content,
      ).toMatchObject([{ text: `Missing ${contentVerifyPermission} permission.` }])
      const refused = (permission: string) => [{ text: `Missing ${permission} permission.` }]
      expect(
        (yield* client.callTool({
          name: 'next_drafts',
          arguments: { state: 'verification_failed' },
        })).content,
      ).toMatchObject(refused(contentEditPermission))
      expect(
        (yield* client.callTool({
          name: 'next_drafts',
          arguments: { state: 'awaiting_verification' },
        })).content,
      ).toMatchObject(refused(contentVerifyPermission))
      expect(
        (yield* client.callTool({
          name: 'fail_verification',
          arguments: { ...target, reasons: ['Incorrect.'] },
        })).content,
      ).toMatchObject(refused(contentVerifyPermission))
      expect(
        (yield* client.callTool({
          name: 'verify_draft',
          arguments: { ...target, originalWording: true },
        })).content,
      ).toMatchObject(refused(contentVerifyPermission))
    }),
  )
})
