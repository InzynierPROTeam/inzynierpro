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
      findGeneralChamber: Effect.fn(
        'Qualifications.SqlChamberDirectoryRepository.findGeneralChamber',
      )(
        code =>
          statements.findGeneralChamberByCode(code).pipe(Effect.map(Option.map(row => row.id))),
        wrap,
      ),
      hasGeneralChamber: Effect.fn(
        'Qualifications.SqlChamberDirectoryRepository.hasGeneralChamber',
      )(id => statements.findGeneralChamber(id).pipe(Effect.map(Option.isSome)), wrap),
      createSession: Effect.fn('Qualifications.SqlChamberDirectoryRepository.createSession')(
        (generalChamberId, entry) =>
          statements.insertSession({ ...entry, generalChamberId }).pipe(Effect.map(row => row.id)),
        wrap,
      ),
      lockSession: Effect.fn('Qualifications.SqlChamberDirectoryRepository.lockSession')(
        id => statements.lockSession(id),
        wrap,
      ),
      saveSession: Effect.fn('Qualifications.SqlChamberDirectoryRepository.saveSession')(
        (id, entry) => statements.updateSession({ ...entry, id }),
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
      )(chamber => statements.insertDistrictChamber(chamber).pipe(Effect.map(row => row.id)), wrap),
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
      )((id, entry) => statements.updateDistrictChamber({ ...entry, id }), wrap),
      deleteDistrictChamber: Effect.fn(
        'Qualifications.SqlChamberDirectoryRepository.deleteDistrictChamber',
      )(id => deletion(statements.deleteDistrictChamber(id))),
    })
  }),
)
