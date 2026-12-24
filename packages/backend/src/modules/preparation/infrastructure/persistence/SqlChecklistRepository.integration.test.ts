import { expect } from '@effect/vitest'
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

const added = (sequence: number, examSessionId = Learners.seededSession) => ({
  sequence: ChecklistSequence.make(sequence),
  examSessionId,
  createdAt,
})

integration('SqlChecklistRepository', shared => {
  shared.layer(onTestDatabase(Layer.merge(SqlChecklistReader.layer, SqlChecklistRepository.layer)))(
    it => {
      it.effect('keeps marks and resets one path of one learner', () =>
        Effect.gen(function* () {
          const checklistRepository = yield* ChecklistRepository
          const checklistReader = yield* ChecklistReader
          const target = yield* Learners.onboardedLearner()
          const other = yield* Learners.onboardedLearner()
          const { userId, pathId } = target

          const { qualificationPathId: secondPathId } =
            yield* target.client.Preparation.CompleteOnboarding({
              payload: Learners.configuration(2),
            })

          const opened = yield* target.client.QualificationProcess.OpenChecklist({
            params: target.params,
          })

          const kept = [
            yield* checklistRepository.add(userId, secondPathId, added(1)),
            yield* checklistRepository.add(other.userId, other.pathId, added(1)),
          ]

          const itemId = opened.entries[0]!.id
          const mark = { checklistId: opened.id, itemId, isTicked: true, changedAt: createdAt }

          yield* checklistRepository.addMarks(userId, pathId, [])
          yield* checklistRepository.addMarks(userId, pathId, [mark])

          const elsewhere = { ...mark, checklistId: kept[0]!.id }
          const theirs = { ...mark, checklistId: kept[1]!.id }

          yield* checklistRepository.addMarks(userId, secondPathId, [elsewhere])
          yield* checklistRepository.addMarks(other.userId, other.pathId, [theirs])

          expect(yield* checklistReader.ticks([opened.id])).toEqual([
            { checklistId: opened.id, itemId, tickedAt: createdAt },
          ])

          yield* checklistRepository.resetPath(userId, pathId)

          expect(yield* checklistReader.latest(userId, pathId)).toEqual(Option.none())
          expect(yield* checklistReader.ticks([opened.id])).toEqual([])
          expect([
            yield* checklistReader.latest(userId, secondPathId),
            yield* checklistReader.latest(other.userId, other.pathId),
          ]).toEqual(kept.map(Option.some))
          expect(yield* checklistReader.ticks(kept.map(checklist => checklist.id))).toHaveLength(2)
        }),
      )

      it.effect('refuses a session outside the general chamber of the path', () =>
        Effect.gen(function* () {
          const checklistRepository = yield* ChecklistRepository
          const { userId, pathId } = yield* Learners.onboardedLearner()

          const refused = yield* Effect.flip(
            checklistRepository.add(userId, pathId, added(1, Learners.architectsSession)),
          )

          expect(refused._tag).toBe('InfrastructureError')
        }),
      )
    },
  )
})
