import {
  type ChamberOfficeId,
  districtChamberOwner,
  generalChamberOwner,
  officeContactRecord,
} from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ChamberContactRepository } from '../../application/ports/ChamberContactRepository.js'
import type { ChamberOwner, OfficeContactEntry, OfficeEntry } from '../../domain/ManagedContacts.js'
import { makeChamberContactWriteStatements } from './ChamberContactWriteStatements.js'

const wrap = InfrastructureError.wrap('ChamberContactRepository')

const ownerColumns = (owner: ChamberOwner) => ({
  generalChamberId: owner.kind === generalChamberOwner ? Option.some(owner.id) : Option.none(),
  districtChamberId: owner.kind === districtChamberOwner ? Option.some(owner.id) : Option.none(),
})

const rowsOf = (officeId: ChamberOfficeId, entries: ReadonlyArray<OfficeContactEntry>) =>
  entries.map(({ value, label }, sortOrder) => ({ officeId, value, label, sortOrder }))

export const layer = Layer.effect(
  ChamberContactRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeChamberContactWriteStatements(sql)

    const saveContacts = Effect.fnUntraced(function* (
      officeId: ChamberOfficeId,
      { phones, emails }: OfficeEntry,
    ) {
      const phoneRows = rowsOf(officeId, phones)
      const emailRows = rowsOf(officeId, emails)

      if (Arr.isArrayNonEmpty(phoneRows)) {
        yield* statements.insertPhones(phoneRows)
      }

      if (Arr.isArrayNonEmpty(emailRows)) {
        yield* statements.insertEmails(emailRows)
      }
    })

    return ChamberContactRepository.of({
      lockOwner: Effect.fn('Qualifications.SqlChamberContactRepository.lockOwner')(
        owner =>
          (owner.kind === generalChamberOwner
            ? statements.lockGeneralOwner(owner.id)
            : statements.lockDistrictOwner(owner.id)
          ).pipe(Effect.map(Option.isSome)),
        wrap,
      ),
      createOffice: Effect.fn('Qualifications.SqlChamberContactRepository.createOffice')(function* (
        owner,
        entry,
        checkedAt,
      ) {
        const { phones: _, emails: __, ...office } = entry

        const { id } = yield* statements.insertOffice({
          ...office,
          ...ownerColumns(owner),
          checkedAt,
        })

        yield* saveContacts(id, entry)

        return id
      }, wrap),
      saveOffice: Effect.fn('Qualifications.SqlChamberContactRepository.saveOffice')(function* (
        id,
        entry,
        checkedAt,
      ) {
        const { phones: _, emails: __, ...office } = entry
        const updated = yield* statements.updateOffice({ ...office, id, checkedAt })

        if (!Arr.isReadonlyArrayNonEmpty(updated)) {
          return false
        }

        yield* statements.deletePhones(id)
        yield* statements.deleteEmails(id)
        yield* saveContacts(id, entry)

        return true
      }, wrap),
      createWebsite: Effect.fn('Qualifications.SqlChamberContactRepository.createWebsite')(
        (owner, entry, checkedAt) =>
          statements
            .insertWebsite({ ...entry, ...ownerColumns(owner), checkedAt })
            .pipe(Effect.map(row => row.id)),
        wrap,
      ),
      saveWebsite: Effect.fn('Qualifications.SqlChamberContactRepository.saveWebsite')(
        (id, entry, checkedAt) =>
          statements
            .updateWebsite({ ...entry, id, checkedAt })
            .pipe(Effect.map(Arr.isReadonlyArrayNonEmpty)),
        wrap,
      ),
      deleteRecord: Effect.fn('Qualifications.SqlChamberContactRepository.deleteRecord')(
        record =>
          (record.type === officeContactRecord
            ? statements.deleteOffice(record.id)
            : statements.deleteWebsite(record.id)
          ).pipe(Effect.map(Arr.isReadonlyArrayNonEmpty)),
        wrap,
      ),
      checkRecord: Effect.fn('Qualifications.SqlChamberContactRepository.checkRecord')(
        (record, checkedAt) =>
          (record.type === officeContactRecord
            ? statements.checkOffice({ id: record.id, checkedAt })
            : statements.checkWebsite({ id: record.id, checkedAt })
          ).pipe(Effect.map(Arr.isReadonlyArrayNonEmpty)),
        wrap,
      ),
      checkChamber: Effect.fn('Qualifications.SqlChamberContactRepository.checkChamber')(function* (
        owner,
        checkedAt,
      ) {
        if (owner.kind === generalChamberOwner) {
          yield* statements.checkGeneralOffices({ id: owner.id, checkedAt })
          yield* statements.checkGeneralWebsites({ id: owner.id, checkedAt })
        } else {
          yield* statements.checkDistrictOffices({ id: owner.id, checkedAt })
          yield* statements.checkDistrictWebsites({ id: owner.id, checkedAt })
        }
      }, wrap),
    })
  }),
)
