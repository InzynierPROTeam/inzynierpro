import { expect } from '@effect/vitest'
import { pathResetConfirmation } from '@inzpro/domain/modules/path-reset/path-reset'
import { DateTime, Effect, Option } from 'effect'
import * as Qualifications from '~backend/modules/qualifications/layers.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import * as QualificationFixtures from '~backend/testing/QualificationFixtures.js'
import { integration } from '~backend/testing/SharedApi.js'

import * as Learners from './Learners.js'

type Entry = { readonly id: string; readonly tickedAt: string | null }

const tickedIds = ({ entries }: { readonly entries: ReadonlyArray<Entry> }) =>
  entries.filter(entry => entry.tickedAt !== null).map(entry => entry.id)

const addItem = (carriesOver: boolean, sortOrder: number) =>
  QualificationFixtures.addChecklistItem({
    generalChamberId: Learners.engineersChamber,
    stageId: Option.none(),
    text: `Item ${sortOrder}`,
    sortOrder,
    carriesOver,
    published: true,
    sourceUrl: 'https://example.com/item',
    checkedAt: DateTime.makeUnsafe('2026-11-20T12:00:00.000Z'),
  })

const publish = (
  ids: ReadonlyArray<Effect.Success<ReturnType<typeof addItem>>>,
  published: boolean,
) => Effect.forEach(ids, id => QualificationFixtures.setChecklistItemPublished(id, published))

integration('learner checklist', shared => {
  shared.layer(onTestDatabase(Qualifications.adapters))(it => {
    it.effect('carries session-independent ticks to a new session and keeps the old list', () =>
      Effect.gen(function* () {
        const { client, params } = yield* Learners.onboardedLearner()
        const open = client.QualificationProcess.OpenChecklist({ params })
        const first = yield* open
        const carried = first.entries.find(entry => entry.carriesOver)!
        const bound = first.entries.find(entry => !entry.carriesOver)!

        const at = (itemId: typeof carried.id) => ({
          params: { ...params, checklistId: first.id, itemId },
        })

        expect((yield* open).id).toBe(first.id)
        yield* client.QualificationProcess.TickChecklistItem(at(carried.id))
        yield* client.QualificationProcess.TickChecklistItem(at(bound.id))

        const examSessionId = yield* Learners.addLaterSession

        yield* client.Preparation.ChangeGoal({
          params,
          payload: {
            examSessionId,
            oralExamDate: null,
            expectedVersion: Learners.firstGoalVersion,
          },
        })

        const next = yield* open

        const refused = yield* Effect.flip(
          client.QualificationProcess.UntickChecklistItem(at(carried.id)),
        )

        const history = yield* client.QualificationProcess.GetChecklistHistory({
          params,
          query: {},
        })

        expect(next.id).not.toBe(first.id)
        expect(tickedIds(next)).toEqual([carried.id])
        expect(tickedIds(yield* open)).toEqual([carried.id])
        expect(refused._tag).toBe('ChecklistNotCurrent')
        expect(history.data.map(checklist => checklist.id)).toEqual([first.id])
        expect(tickedIds(history.data[0]!).toSorted()).toEqual([carried.id, bound.id].toSorted())
      }),
    )

    it.effect('keeps the ticks of an unpublished item until it is published again', () =>
      Effect.gen(function* () {
        const carried = yield* addItem(true, 1000)
        const bound = yield* addItem(false, 1001)
        const added = [carried, bound]
        const { client, params } = yield* Learners.onboardedLearner()
        const open = client.QualificationProcess.OpenChecklist({ params })
        const history = client.QualificationProcess.GetChecklistHistory({ params, query: {} })
        const first = yield* open

        const at = (checklistId: typeof first.id, itemId: typeof carried) => ({
          params: { ...params, checklistId, itemId },
        })

        const own = ({ entries }: { readonly entries: ReadonlyArray<Entry> }) =>
          entries.filter(entry => added.some(id => id === entry.id))

        yield* client.QualificationProcess.TickChecklistItem(at(first.id, carried))

        const ticked = own(
          yield* client.QualificationProcess.TickChecklistItem(at(first.id, bound)),
        )

        yield* publish(added, false)

        const examSessionId = yield* Learners.addLaterSession

        yield* client.Preparation.ChangeGoal({
          params,
          payload: {
            examSessionId,
            oralExamDate: null,
            expectedVersion: Learners.firstGoalVersion,
          },
        })

        const next = yield* open

        const refusedTick = yield* Effect.flip(
          client.QualificationProcess.TickChecklistItem(at(next.id, carried)),
        )

        const refusedUntick = yield* Effect.flip(
          client.QualificationProcess.UntickChecklistItem(at(next.id, carried)),
        )

        expect(own(next)).toEqual([])
        expect(refusedTick._tag).toBe('ChecklistItemNotFound')
        expect(refusedUntick._tag).toBe('ChecklistItemNotFound')
        expect(own((yield* history).data[0]!)).toEqual([])

        yield* publish(added, true)

        const republished = own(yield* open)

        expect(republished.map(entry => entry.tickedAt)).toEqual([ticked[0]!.tickedAt, null])
        expect(own((yield* history).data[0]!)).toEqual(ticked)
        yield* publish(added, false)
      }),
    )

    it.effect('unticks an item and starts over after a path reset', () =>
      Effect.gen(function* () {
        const { client, params } = yield* Learners.onboardedLearner()
        const open = client.QualificationProcess.OpenChecklist({ params })
        const first = yield* open
        const at = { params: { ...params, checklistId: first.id, itemId: first.entries[0]!.id } }

        expect(tickedIds(yield* client.QualificationProcess.TickChecklistItem(at))).toHaveLength(1)
        expect(tickedIds(yield* client.QualificationProcess.UntickChecklistItem(at))).toEqual([])
        expect(tickedIds(yield* open)).toEqual([])
        yield* client.QualificationProcess.TickChecklistItem(at)

        yield* client.PathReset.ResetPath({
          params,
          payload: {
            confirmation: pathResetConfirmation,
            expectedVersion: Learners.firstPathVersion,
          },
        })

        const fresh = yield* open

        expect(fresh.id).not.toBe(first.id)
        expect(tickedIds(fresh)).toEqual([])
      }),
    )
  })
})
