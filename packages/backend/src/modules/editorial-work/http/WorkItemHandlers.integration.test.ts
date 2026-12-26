import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { staffRole } from '@inzpro/domain/common/role'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Result } from 'effect'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'
import { staffVisitor } from '~backend/testing/StaffVisitors.js'

import * as WorkItemFixtures from '../testing/WorkItemFixtures.js'

const limit = PageLimit.make(10)

const tagOf = (result: Result.Result<unknown, { readonly _tag: string }>) =>
  Result.isFailure(result) ? result.failure._tag : 'done'

const createTask = Effect.gen(function* () {
  const handler = yield* WorkItemFixtures.handlerVisitor

  const { id } = yield* handler.client.WorkItems.CreateTask({
    payload: { title: 'Przejrzyj', description: 'Opis', priority: 'high', targets: [] },
  })

  return { ...handler, params: { id } }
})

integration('work item endpoints', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('create, assign, prioritise and annotate a task, and keep its history', () =>
      Effect.gen(function* () {
        const { client, params, userId } = yield* createTask

        yield* client.WorkItems.AssignWork({ params, payload: { assigneeId: userId } })
        yield* client.WorkItems.PrioritizeWork({ params, payload: { priority: 'urgent' } })
        yield* client.WorkItems.NoteWork({ params, payload: { note: 'Sprawdzić normę.' } })

        const item = yield* client.WorkItems.GetWorkItem({ params })
        const history = yield* client.WorkItems.ListWorkHistory({ params, query: { limit } })

        const mine = yield* client.WorkItems.ListWorkItems({
          query: { assignee: 'me', limit },
        })

        expect(item).toMatchObject({
          title: 'Przejrzyj',
          description: 'Opis',
          kind: 'task',
          status: 'open',
          priority: 'urgent',
          assigneeId: userId,
        })
        expect(history.data.map(entry => entry.kind).toSorted()).toEqual([
          'assignment',
          'note',
          'priority',
          'status',
        ])
        expect(history.data.find(entry => entry.kind === 'note')?.value).toBe('Sprawdzić normę.')
        expect(mine.data.map(listed => listed.id)).toEqual([params.id])
        expect((yield* client.WorkItems.GetWorkCounts()).mine).toBe(1)
        expect(
          (yield* client.WorkItems.ListWorkTargets({ params, query: { limit } })).data,
        ).toEqual([])
        expect(
          (yield* client.WorkItems.ListWorkAssignees({ query: { id: userId, limit } })).data,
        ).toMatchObject([{ id: userId }])
      }),
    )

    it.effect('refuse an unknown item, an ineligible assignee and a stale target', () =>
      Effect.gen(function* () {
        const { client, params } = yield* createTask
        const outsider = yield* staffVisitor({ role: staffRole, permissions: [] })
        const unknown = { id: WorkItemId.make(yield* WorkItemFixtures.uuid) }

        const refusals = yield* Effect.all(
          [
            client.WorkItems.GetWorkItem({ params: unknown }),
            client.WorkItems.NoteWork({ params: unknown, payload: { note: 'x' } }),
            client.WorkItems.AssignWork({ params, payload: { assigneeId: outsider.userId } }),
            client.WorkItems.CreateTask({
              payload: {
                title: 'Z pytaniem',
                description: '',
                priority: 'normal',
                targets: [{ type: 'written_question', targetId: unknown.id }],
              },
            }),
          ],
          { mode: 'result' },
        )

        expect(refusals.map(tagOf)).toEqual([
          'WorkConflict',
          'WorkConflict',
          'WorkConflict',
          'WorkConflict',
        ])
      }),
    )

    it.effect('refuse everyone who does not handle work', () =>
      Effect.gen(function* () {
        const { params } = yield* createTask
        const { client } = yield* staffVisitor({ role: staffRole, permissions: [] })
        const query = { limit }

        const refusals = yield* Effect.all(
          [
            client.WorkItems.ListWorkItems({ query }),
            client.WorkItems.GetWorkItem({ params }),
            client.WorkItems.GetWorkCounts(),
            client.WorkItems.ListWorkAssignees({ query }),
            client.WorkItems.ListWorkPaths({ query }),
            client.WorkItems.ListWorkTargets({ params, query }),
            client.WorkItems.ListWorkHistory({ params, query }),
            client.WorkItems.SearchCatalogue({ query: { search: '', limit } }),
            client.WorkItems.AssignWork({ params, payload: { assigneeId: null } }),
            client.WorkItems.PrioritizeWork({ params, payload: { priority: 'low' } }),
            client.WorkItems.NoteWork({ params, payload: { note: 'x' } }),
            client.WorkItems.CreateTask({
              payload: { title: 'x', description: '', priority: 'low', targets: [] },
            }),
          ],
          { mode: 'result' },
        )

        expect(new Set(refusals.map(tagOf))).toEqual(new Set(['StaffPermissionRequired']))
      }),
    )
  })
})
