import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { DateTime, Effect, Layer, Option } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'

import { ChecklistReader } from '../../application/ports/ChecklistReader.js'
import { ChecklistRepository } from '../../application/ports/ChecklistRepository.js'
import { ChecklistSequence } from '../../domain/QualificationChecklist.js'
import * as Learners from '../../testing/Learners.js'
import * as SqlChecklistReader from './SqlChecklistReader.js'
import * as SqlChecklistRepository from './SqlChecklistRepository.js'

const createdAt = DateTime.makeUnsafe('2026-11-12T08:00:00.000Z')

integration('SqlChecklistReader', shared => {
  shared.layer(onTestDatabase(Layer.merge(SqlChecklistReader.layer, SqlChecklistRepository.layer)))(
    it => {
      it.effect('takes the latest mark and pages past checklists from the newest', () =>
        Effect.gen(function* () {
          const checklistRepository = yield* ChecklistRepository
          const checklistReader = yield* ChecklistReader
          const { userId, pathId, client, params } = yield* Learners.onboardedLearner()
          const { entries, id } = yield* client.QualificationProcess.OpenChecklist({ params })

          const add = (sequence: number) =>
            checklistRepository.add(userId, pathId, {
              sequence: ChecklistSequence.make(sequence),
              examSessionId: Learners.seededSession,
              createdAt,
            })

          const other = yield* Learners.onboardedLearner()

          const { qualificationPathId: secondPathId } =
            yield* client.Preparation.CompleteOnboarding({ payload: Learners.configuration(2) })

          yield* client.QualificationProcess.OpenChecklist({
            params: { qualificationPathId: secondPathId },
          })
          yield* other.client.QualificationProcess.OpenChecklist({ params: other.params })

          const second = yield* add(2)
          const current = yield* add(3)

          const mark = (itemId: (typeof entries)[number]['id'], isTicked: boolean) => ({
            checklistId: id,
            itemId,
            isTicked,
            changedAt: createdAt,
          })

          yield* checklistRepository.addMarks(userId, pathId, [
            mark(entries[0]!.id, true),
            mark(entries[1]!.id, true),
            mark(entries[0]!.id, false),
          ])

          const newest = yield* checklistReader.archived(userId, pathId, Option.some(current.id), {
            limit: PageLimit.make(1),
          })

          const all = yield* checklistReader.archived(userId, pathId, Option.none(), {
            limit: PageLimit.make(10),
          })

          expect((yield* checklistReader.ticks([id])).map(tick => tick.itemId)).toEqual([
            entries[1]!.id,
          ])
          expect(yield* checklistReader.ticks([])).toEqual([])
          expect(yield* checklistReader.latest(userId, pathId)).toEqual(Option.some(current))
          expect(newest.data.map(checklist => checklist.id)).toEqual([second.id])
          expect(newest.meta.hasMore).toBe(true)
          expect(all.data.map(checklist => checklist.sequence)).toEqual([3, 2, 1])
          expect(all.data[0]?.examSession.id).toBe(Learners.seededSession)
        }),
      )
    },
  )
})
