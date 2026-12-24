import { expect } from '@effect/vitest'
import { pathResetConfirmation } from '@inzpro/domain/modules/path-reset/path-reset'
import { Effect } from 'effect'
import * as Qualifications from '~backend/modules/qualifications/layers.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'

import * as Learners from './Learners.js'

type Entry = { readonly id: string; readonly tickedAt: string | null }

const tickedIds = ({ entries }: { readonly entries: ReadonlyArray<Entry> }) =>
  entries.filter(entry => entry.tickedAt !== null).map(entry => entry.id)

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
