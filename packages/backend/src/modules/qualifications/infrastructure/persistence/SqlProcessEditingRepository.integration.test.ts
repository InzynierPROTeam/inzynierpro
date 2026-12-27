import { expect } from '@effect/vitest'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { DateTime, Effect, Layer, Option } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'

import { ManagedProcessReader } from '../../application/ports/ManagedProcessReader.js'
import { ProcessEditingRepository } from '../../application/ports/ProcessEditingRepository.js'
import * as process from '../../testing/ProcessStubs.js'
import * as SqlManagedProcessReader from './SqlManagedProcessReader.js'
import * as SqlProcessEditingRepository from './SqlProcessEditingRepository.js'

const chamberId = process.chamberId
const otherChamberId = GeneralChamberId.make('50000000-0000-7000-8000-000000000002')
const ownDistrict = DistrictChamberId.make('51000000-0000-7000-8000-000000000001')
const created = DateTime.makeUnsafe('2027-01-01T00:00:00.000Z')
const checked = DateTime.makeUnsafe('2027-02-01T00:00:00.000Z')

integration('SqlProcessEditingRepository', shared => {
  shared.layer(
    onTestDatabase(
      Layer.mergeAll(
        SqlProcessEditingRepository.layer,
        SqlManagedProcessReader.layer,
        Transaction.layer,
      ),
    ),
  )(it => {
    it.effect('keeps stages, dates and items of a chamber', () =>
      Effect.gen(function* () {
        const processEditingRepository = yield* ProcessEditingRepository
        const managedProcessReader = yield* ManagedProcessReader
        const code = process.stageCode
        const entry = { ...process.stageEntry, sortOrder: 901 }

        const stageId = yield* processEditingRepository
          .createStage({ ...entry, generalChamberId: chamberId, code: process.stageCode }, created)
          .pipe(
            Effect.catchCause(() =>
              Effect.die('the stage code of the stub must be free in the seeded chamber'),
            ),
          )

        const scope = { ...process.scope, stageId }

        const dateId = yield* processEditingRepository.createDate(
          scope,
          process.dateEntry,
          Option.some(created),
          created,
        )

        const itemId = yield* processEditingRepository.createItem(
          chamberId,
          { ...process.itemEntry, stageId: Option.some(stageId), sortOrder: 901 },
          created,
        )

        expect(yield* processEditingRepository.hasStageCode(chamberId, code)).toBe(true)
        expect(
          yield* processEditingRepository.isStageOrderTaken(chamberId, 901, Option.none()),
        ).toBe(true)
        expect(
          yield* processEditingRepository.isStageOrderTaken(chamberId, 901, Option.some(stageId)),
        ).toBe(false)
        expect(
          yield* processEditingRepository.isItemOrderTaken(chamberId, 901, Option.some(itemId)),
        ).toBe(false)
        expect(yield* processEditingRepository.hasStage(otherChamberId, stageId)).toBe(false)
        expect(
          yield* processEditingRepository.fitsScope(
            chamberId,
            scope.examSessionId,
            Option.some(ownDistrict),
          ),
        ).toBe(true)
        expect(
          yield* processEditingRepository.fitsScope(
            otherChamberId,
            scope.examSessionId,
            Option.none(),
          ),
        ).toBe(false)

        yield* processEditingRepository.saveDate(
          dateId,
          { ...process.dateEntry, isConfirmed: true },
          Option.some(checked),
          checked,
        )

        expect(yield* processEditingRepository.lockDate(scope)).toMatchObject(
          Option.some({ id: dateId, isConfirmed: true, changedAt: Option.some(checked) }),
        )

        yield* processEditingRepository.saveStage(stageId, { ...entry, name: 'Po' }, checked)
        yield* processEditingRepository.saveItem(
          itemId,
          { ...process.itemEntry, stageId: Option.none(), sortOrder: 902, text: 'Po' },
          checked,
        )

        for (const record of [
          { type: 'process-stage', id: stageId },
          { type: 'stage-date', id: dateId },
          { type: 'checklist-item', id: itemId },
        ] as const) {
          expect(yield* processEditingRepository.checkRecord(record, checked)).toBe(true)
        }

        const stored = yield* managedProcessReader.process(chamberId)

        expect(stored.stages).toContainEqual(
          expect.objectContaining({ id: stageId, name: 'Po', checkedAt: checked }),
        )
        expect(stored.checklistItems).toContainEqual(
          expect.objectContaining({ id: itemId, text: 'Po', checkedAt: checked }),
        )
        expect(yield* processEditingRepository.removeDate(dateId, checked)).toBe(true)
        expect(yield* processEditingRepository.removeDate(dateId, checked)).toBe(false)
        expect(yield* processEditingRepository.lockDate(scope)).toStrictEqual(Option.none())
        expect(
          yield* processEditingRepository.createDate(
            scope,
            process.dateEntry,
            Option.none(),
            checked,
          ),
        ).not.toBe(dateId)
      }),
    )

    it.effect('makes a second editor wait for the chamber', () =>
      Effect.gen(function* () {
        const processEditingRepository = yield* ProcessEditingRepository
        const transaction = yield* Transaction
        const { stages, checklistItems } = yield* (yield* ManagedProcessReader).process(chamberId)
        const [stage] = stages
        const [item] = checklistItems

        if (stage === undefined || item === undefined) {
          return yield* Effect.die('the seeded chamber has stages and checklist items')
        }

        const chamber = processEditingRepository.lockChamber(chamberId)
        const byStage = processEditingRepository.lockStageChamber(stage.id)
        const byItem = processEditingRepository.lockItemChamber(item.id)

        const [locked, waiting] = yield* overlap(chamber, transaction.run(byStage))
        const [held, queued] = yield* overlap(byItem, transaction.run(chamber))

        expect([locked, queued]).toEqual([true, true])
        expect(waiting).toEqual(held)
      }),
    )
  })
})
