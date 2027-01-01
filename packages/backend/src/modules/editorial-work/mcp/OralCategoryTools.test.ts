import { expect, it } from '@effect/vitest'
import { staffRole } from '@inzpro/domain/common/role'
import { Effect, Layer } from 'effect'
import { McpProtocol, McpServer, McpTest } from 'effect/ai'
import { OralCategoryTree } from '~backend/modules/learning-content/public.js'
import * as fix from '~backend/modules/learning-content/testing/EditingStubs.js'
import { QualificationDirectory } from '~backend/modules/qualifications/public.js'
import type { StaffChanges } from '~backend/modules/staff/public.js'
import type { Transaction } from '~backend/runtime/database/Transaction.js'
import { CurrentStaff } from '~backend/runtime/mcp/CurrentStaff.js'
import { ProposalLimits } from '~backend/runtime/mcp/ProposalLimits.js'

import { ProposalWork } from '../application/work-items/ProposalWork.js'
import { OralCategoryToolkit } from './OralCategoryToolkit.js'
import * as OralCategoryTools from './OralCategoryTools.js'

it.effect('refuses every category tool without edit access', () =>
  Effect.gen(function* () {
    const recorder = fix.makeRecorder()

    const provided = McpServer.middleware<{
      provides:
        | CurrentStaff
        | ProposalLimits
        | StaffChanges
        | Transaction
        | OralCategoryTree
        | QualificationDirectory
        | ProposalWork
    }>()(effect =>
      effect.pipe(
        Effect.provideService(CurrentStaff, {
          userId: fix.actorId,
          role: staffRole,
          permissions: [],
        }),
        Effect.provide(
          Layer.mergeAll(
            recorder.staff({ refused: true }),
            Layer.mock(OralCategoryTree)({
              documentRoot: () => Effect.succeed({ id: fix.categoryId }),
            }),
            Layer.mock(QualificationDirectory)({}),
            Layer.mock(ProposalWork)({}),
            Layer.mock(ProposalLimits)({ take: () => Effect.void }),
          ),
        ),
      ),
    )

    const registrations = McpServer.toolkit(OralCategoryToolkit).pipe(
      Layer.provide(provided.layer),
      Layer.provide(OralCategoryTools.layer),
    )

    const client = yield* McpTest.makeClient(registrations, {
      protocols: [McpProtocol.v2025_11_25],
    })

    const name = 'Prawo'

    for (const call of [
      { name: 'create_document_category', arguments: { documentId: fix.documentId, name } },
      { name: 'propose_topic_category', arguments: { name, description: null, pathIds: [] } },
      {
        name: 'propose_subcategory',
        arguments: { name, description: null, categoryId: fix.categoryId },
      },
    ]) {
      const result = yield* client.callTool(call)
      expect(result.content).toMatchObject([{ text: 'Requires content:edit.' }])
    }
  }),
)
