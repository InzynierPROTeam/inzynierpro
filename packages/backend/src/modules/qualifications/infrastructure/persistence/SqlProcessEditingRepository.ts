import {
  processStageRecord,
  stageDateRecord,
} from '@inzpro/domain/modules/qualification-process/process-stage'
import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ProcessEditingRepository } from '../../application/ports/ProcessEditingRepository.js'
import { makeProcessWriteStatements } from './ProcessWriteStatements.js'

const wrap = InfrastructureError.wrap('ProcessEditingRepository')

export const layer = Layer.effect(
  ProcessEditingRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeProcessWriteStatements(sql)

    return ProcessEditingRepository.of({
      lockChamber: Effect.fn('Qualifications.SqlProcessEditingRepository.lockChamber')(
        id => statements.lockChamber(id).pipe(Effect.map(Option.isSome)),
        wrap,
      ),
      lockStageChamber: Effect.fn('Qualifications.SqlProcessEditingRepository.lockStageChamber')(
        id =>
          statements.lockStageChamber(id).pipe(Effect.map(Option.map(row => row.generalChamberId))),
        wrap,
      ),
      lockItemChamber: Effect.fn('Qualifications.SqlProcessEditingRepository.lockItemChamber')(
        id =>
          statements.lockItemChamber(id).pipe(Effect.map(Option.map(row => row.generalChamberId))),
        wrap,
      ),
      hasStageCode: Effect.fn('Qualifications.SqlProcessEditingRepository.hasStageCode')(
        (generalChamberId, code) =>
          statements
            .findStageCode({ generalChamberId, code })
            .pipe(Effect.map(Arr.isReadonlyArrayNonEmpty)),
        wrap,
      ),
      isStageOrderTaken: Effect.fn('Qualifications.SqlProcessEditingRepository.isStageOrderTaken')(
        (generalChamberId, sortOrder, exceptId) =>
          statements
            .findStageOrder({ generalChamberId, sortOrder, exceptId: Option.getOrNull(exceptId) })
            .pipe(Effect.map(Arr.isReadonlyArrayNonEmpty)),
        wrap,
      ),
      isItemOrderTaken: Effect.fn('Qualifications.SqlProcessEditingRepository.isItemOrderTaken')(
        (generalChamberId, sortOrder, exceptId) =>
          statements
            .findItemOrder({ generalChamberId, sortOrder, exceptId: Option.getOrNull(exceptId) })
            .pipe(Effect.map(Arr.isReadonlyArrayNonEmpty)),
        wrap,
      ),
      hasStage: Effect.fn('Qualifications.SqlProcessEditingRepository.hasStage')(
        (generalChamberId, id) =>
          statements
            .findChamberStage({ generalChamberId, id })
            .pipe(Effect.map(Arr.isReadonlyArrayNonEmpty)),
        wrap,
      ),
      fitsScope: Effect.fn('Qualifications.SqlProcessEditingRepository.fitsScope')(
        (generalChamberId, examSessionId, districtChamberId) =>
          statements
            .findScope({ generalChamberId, examSessionId, districtChamberId })
            .pipe(Effect.map(Arr.isReadonlyArrayNonEmpty)),
        wrap,
      ),
      createStage: Effect.fn('Qualifications.SqlProcessEditingRepository.createStage')(
        (stage, checkedAt) =>
          statements.insertStage({ ...stage, checkedAt }).pipe(Effect.map(row => row.id)),
        wrap,
      ),
      saveStage: Effect.fn('Qualifications.SqlProcessEditingRepository.saveStage')(
        (id, entry, checkedAt) =>
          statements.updateStage({ ...entry, id, checkedAt }).pipe(Effect.asVoid),
        wrap,
      ),
      lockDate: Effect.fn('Qualifications.SqlProcessEditingRepository.lockDate')(
        scope => statements.lockDate(scope),
        wrap,
      ),
      createDate: Effect.fn('Qualifications.SqlProcessEditingRepository.createDate')(
        (scope, entry, changedAt, checkedAt) =>
          statements
            .insertDate({ ...scope, ...entry, changedAt, checkedAt })
            .pipe(Effect.map(row => row.id)),
        wrap,
      ),
      saveDate: Effect.fn('Qualifications.SqlProcessEditingRepository.saveDate')(
        (id, entry, changedAt, checkedAt) =>
          statements.updateDate({ ...entry, id, changedAt, checkedAt }).pipe(Effect.asVoid),
        wrap,
      ),
      removeDate: Effect.fn('Qualifications.SqlProcessEditingRepository.removeDate')(
        (id, removedAt) =>
          statements
            .removeDate({ id, removedAt: Option.some(removedAt) })
            .pipe(Effect.map(Arr.isReadonlyArrayNonEmpty)),
        wrap,
      ),
      createItem: Effect.fn('Qualifications.SqlProcessEditingRepository.createItem')(
        (generalChamberId, entry, checkedAt) =>
          statements
            .insertItem({ ...entry, generalChamberId, checkedAt })
            .pipe(Effect.map(row => row.id)),
        wrap,
      ),
      saveItem: Effect.fn('Qualifications.SqlProcessEditingRepository.saveItem')(
        (id, entry, checkedAt) =>
          statements.updateItem({ ...entry, id, checkedAt }).pipe(Effect.asVoid),
        wrap,
      ),
      checkRecord: Effect.fn('Qualifications.SqlProcessEditingRepository.checkRecord')(function* (
        record,
        checkedAt,
      ) {
        if (record.type === processStageRecord) {
          const stages = yield* statements.checkStage({ id: record.id, checkedAt })

          return Arr.isReadonlyArrayNonEmpty(stages)
        }

        if (record.type === stageDateRecord) {
          const dates = yield* statements.checkDate({ id: record.id, checkedAt })

          return Arr.isReadonlyArrayNonEmpty(dates)
        }

        const items = yield* statements.checkItem({ id: record.id, checkedAt })

        return Arr.isReadonlyArrayNonEmpty(items)
      }, wrap),
    })
  }),
)
