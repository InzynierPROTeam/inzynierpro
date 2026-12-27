import { describe, expect, it } from '@effect/vitest'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { WorkSourceCount } from '@inzpro/domain/modules/work-items/work-item'
import { DateTime, Effect, Layer, Option } from 'effect'
import { McpProtocol, McpServer, McpTest } from 'effect/ai'
import { WorkItemDescriptions, WorkItemSources } from '~backend/modules/editorial-work/public.js'
import { editor, pageOf } from '~backend/modules/editorial-work/testing/WorkItemPorts.js'
import { idOf, itemIdOf } from '~backend/modules/editorial-work/testing/WorkItemSamples.js'
import { EditorialQuestions } from '~backend/modules/learning-content/public.js'
import { StaffAccess, StaffPermissionMissing } from '~backend/modules/staff/public.js'
import { SubmissionsForEditors } from '~backend/modules/submissions/public.js'
import {
  questionReport,
  recalledSet,
} from '~backend/modules/submissions/testing/SubmissionSamples.js'
import { CurrentStaff } from '~backend/runtime/mcp/CurrentStaff.js'
import { contentAccessRefusal } from '~backend/runtime/mcp/ToolBoundary.js'

import { WorkItemContextToolkit } from './WorkItemContextToolkit.js'
import * as WorkItemContextTools from './WorkItemContextTools.js'

const createdAt = DateTime.makeUnsafe('2026-05-01T10:00:00.000Z')

const item = {
  id: itemIdOf(1),
  title: Option.none(),
  chamberDataReason: Option.none(),
  description: 'Sprawdzić odpowiedź.',
  kind: 'question_issue' as const,
  status: 'open' as const,
  priority: 'normal' as const,
  assigneeId: Option.some(editor),
  assigneeName: Option.some('Edyta Redaktor'),
  needsReassignment: false,
  submissionCount: WorkSourceCount.make(2),
  createdAt,
  updatedAt: createdAt,
  previousId: Option.none(),
  resolvingRevisionId: Option.none(),
  mergedInto: Option.none(),
}

const sent = {
  clientVersion: Option.none(),
  locationId: Option.none(),
  examSession: Option.none(),
  chamber: Option.none(),
}

const submissions = [
  { ...sent, type: 'recalled_question_set' as const, set: recalledSet },
  { ...sent, type: 'question_report' as const, report: questionReport },
]

const sources = [
  { type: 'question_report' as const, id: questionReport.id, path: Option.none(), attached: true },
  {
    type: 'recalled_question_set' as const,
    id: recalledSet.id,
    path: Option.none(),
    attached: true,
  },
]

const reads = Layer.mergeAll(
  Layer.mock(WorkItemDescriptions)({
    describe: () =>
      Effect.succeedSome({
        item,
        questions: [{ type: 'written_question', targetId: idOf(60) }],
      }),
  }),
  Layer.mock(WorkItemSources)({
    list: () => Effect.succeed(pageOf(sources)),
    assessments: () => Effect.succeed([]),
  }),
  Layer.mock(SubmissionsForEditors)({ byReferences: () => Effect.succeed(submissions) }),
  Layer.mock(EditorialQuestions)({ previews: () => Effect.succeed([]) }),
)

type Provided =
  | CurrentStaff
  | StaffAccess
  | WorkItemDescriptions
  | WorkItemSources
  | SubmissionsForEditors
  | EditorialQuestions

const provided = (access: Effect.Effect<void, StaffPermissionMissing>) =>
  McpServer.middleware<{ provides: Provided }>()(effect =>
    effect.pipe(
      Effect.provideService(CurrentStaff, { userId: editor, role: staffRole, permissions: [] }),
      Effect.provide(
        Layer.merge(Layer.mock(StaffAccess)({ requireContentAccess: () => access }), reads),
      ),
    ),
  )

const read = (access: Effect.Effect<void, StaffPermissionMissing>) =>
  McpTest.makeClient(
    McpServer.toolkit(WorkItemContextToolkit).pipe(
      Layer.provide(provided(access).layer),
      Layer.provide(WorkItemContextTools.layer),
    ),
    { protocols: [McpProtocol.v2025_11_25] },
  ).pipe(
    Effect.flatMap(client =>
      client.callTool({ name: 'read_work_item', arguments: { workItemId: itemIdOf(1) } }),
    ),
  )

describe('WorkItemContextTools', () => {
  it.effect('returns the item with what was reported', () =>
    Effect.gen(function* () {
      const answered = yield* read(Effect.void)

      expect(answered.structuredContent).toMatchObject({
        questions: [{ kind: 'written_question', questionId: idOf(60) }],
        sources: {
          items: [
            { type: 'question_report', category: questionReport.kind },
            { type: 'recalled_question_set', examPart: recalledSet.context.examPart },
          ],
        },
      })
    }),
  )

  it.effect('returns nothing about who works on the item or how reports were answered', () =>
    Effect.gen(function* () {
      const answered = yield* read(Effect.void)
      const serialized = JSON.stringify(answered)

      expect(serialized).not.toContain('Edyta Redaktor')
      expect(serialized).not.toContain('assignee')
      expect(serialized).not.toContain('editorReply')
      expect(serialized).not.toContain('author')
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
