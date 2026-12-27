import { Array as Arr, Effect, Layer, Option, type Schema } from 'effect'
import { SqlClient, type SqlError } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import {
  ChamberDirectoryRepository,
  recordDeleted,
  recordInUse,
  recordMissing,
  type RecordDeletion,
} from '../../application/ports/ChamberDirectoryRepository.js'
import { makeChamberDirectoryWriteStatements } from './ChamberDirectoryWriteStatements.js'

const wrap = InfrastructureError.wrap('ChamberDirectoryRepository')

const deletion = <R>(
  deleted: Effect.Effect<ReadonlyArray<object>, SqlError.SqlError | Schema.SchemaError, R>,
) =>
  deleted.pipe(
    Effect.map((rows): RecordDeletion =>
      Arr.isReadonlyArrayNonEmpty(rows) ? recordDeleted : recordMissing,
    ),
    Effect.catchReason('SqlError', 'ConstraintError', (): Effect.Effect<RecordDeletion> =>
      Effect.succeed(recordInUse),
    ),
    wrap,
  )

export const layer = Layer.effect(
  ChamberDirectoryRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeChamberDirectoryWriteStatements(sql)

    return ChamberDirectoryRepository.of({
      lockGeneralChamber: Effect.fn(
        'Qualifications.SqlChamberDirectoryRepository.lockGeneralChamber',
      )(
        code =>
          statements.lockGeneralChamberByCode(code).pipe(Effect.map(Option.map(row => row.id))),
        wrap,
      ),
      hasGeneralChamber: Effect.fn(
        'Qualifications.SqlChamberDirectoryRepository.hasGeneralChamber',
      )(id => statements.findGeneralChamber(id).pipe(Effect.map(Option.isSome)), wrap),
      createSession: Effect.fn('Qualifications.SqlChamberDirectoryRepository.createSession')(
        (generalChamberId, entry, checkedAt) =>
          statements
            .insertSession({ ...entry, generalChamberId, checkedAt })
            .pipe(Effect.map(row => row.id)),
        wrap,
      ),
      lockSession: Effect.fn('Qualifications.SqlChamberDirectoryRepository.lockSession')(
        id => statements.lockSession(id),
        wrap,
      ),
      saveSession: Effect.fn('Qualifications.SqlChamberDirectoryRepository.saveSession')(
        (id, entry, checkedAt) => statements.updateSession({ ...entry, id, checkedAt }),
        wrap,
      ),
      deleteSession: Effect.fn('Qualifications.SqlChamberDirectoryRepository.deleteSession')(id =>
        deletion(statements.deleteSession(id)),
      ),
      hasDistrictChamberCode: Effect.fn(
        'Qualifications.SqlChamberDirectoryRepository.hasDistrictChamberCode',
      )(
        code =>
          statements.findDistrictChamberCode(code).pipe(Effect.map(Arr.isReadonlyArrayNonEmpty)),
        wrap,
      ),
      isDistrictOrderTaken: Effect.fn(
        'Qualifications.SqlChamberDirectoryRepository.isDistrictOrderTaken',
      )(
        (generalChamberId, sortOrder, exceptId) =>
          statements
            .findDistrictOrder({
              generalChamberId,
              sortOrder,
              exceptId: Option.getOrNull(exceptId),
            })
            .pipe(Effect.map(Arr.isReadonlyArrayNonEmpty)),
        wrap,
      ),
      createDistrictChamber: Effect.fn(
        'Qualifications.SqlChamberDirectoryRepository.createDistrictChamber',
      )(
        (chamber, checkedAt) =>
          statements
            .insertDistrictChamber({ ...chamber, checkedAt })
            .pipe(Effect.map(row => row.id)),
        wrap,
      ),
      lockDistrictChamberOwner: Effect.fn(
        'Qualifications.SqlChamberDirectoryRepository.lockDistrictChamberOwner',
      )(
        id =>
          statements
            .lockDistrictChamberOwner(id)
            .pipe(Effect.map(Option.map(row => row.generalChamberId))),
        wrap,
      ),
      saveDistrictChamber: Effect.fn(
        'Qualifications.SqlChamberDirectoryRepository.saveDistrictChamber',
      )(
        (id, entry, checkedAt) => statements.updateDistrictChamber({ ...entry, id, checkedAt }),
        wrap,
      ),
      checkSession: Effect.fn('Qualifications.SqlChamberDirectoryRepository.checkSession')(
        (id, checkedAt) =>
          statements.checkSession({ id, checkedAt }).pipe(Effect.map(Arr.isReadonlyArrayNonEmpty)),
        wrap,
      ),
      checkDistrictChamber: Effect.fn(
        'Qualifications.SqlChamberDirectoryRepository.checkDistrictChamber',
      )(
        (id, checkedAt) =>
          statements
            .checkDistrictChamber({ id, checkedAt })
            .pipe(Effect.map(Arr.isReadonlyArrayNonEmpty)),
        wrap,
      ),
      deleteDistrictChamber: Effect.fn(
        'Qualifications.SqlChamberDirectoryRepository.deleteDistrictChamber',
      )(id => deletion(statements.deleteDistrictChamber(id))),
    })
  }),
)
