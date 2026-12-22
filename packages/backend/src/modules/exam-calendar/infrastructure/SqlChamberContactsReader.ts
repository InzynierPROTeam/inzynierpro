import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { ChamberContactsReader } from '~backend/modules/exam-calendar/application/ChamberContactsReader.js'
import type { ChamberOffice } from '~backend/modules/exam-calendar/domain/ChamberContactModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { makeChamberContactStatements } from './ChamberContactsStatements.js'
import { makeExamCalendarLookups } from './ExamCalendarStatements.js'

type Chamber = {
  readonly id: GeneralChamberId | DistrictChamberId
  readonly name: string
  readonly shortName: string
}

export const layer = Layer.effect(
  ChamberContactsReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeChamberContactStatements(sql)
    const lookups = makeExamCalendarLookups(sql)

    const contacts = Effect.fn('ChamberContactsReader.contacts')(function* <T extends Chamber>(
      chamber: T,
      district: boolean,
    ) {
      const owner = { chamberId: chamber.id, district }
      const offices = yield* statements.findOffices(owner)
      const phones = yield* statements.findPhones(owner)
      const emails = yield* statements.findEmails(owner)
      const websites = yield* statements.findWebsites(owner)

      return {
        ...chamber,
        offices: offices.map((office): ChamberOffice => ({
          ...office,
          phones: phones
            .filter(c => c.officeId === office.id)
            .map(({ value, label }) => ({ value, label })),
          emails: emails
            .filter(c => c.officeId === office.id)
            .map(({ value, label }) => ({ value, label })),
        })),
        websites,
      }
    })

    return ChamberContactsReader.of({
      generalForPath: Effect.fn('ChamberContactsReader.generalForPath')(function* (pathId) {
        const chamber = yield* statements.findGeneralChamberForPath(pathId)

        return yield* contacts(chamber, false)
      }, InfrastructureError.wrap('ChamberContactsReader')),
      district: Effect.fn('ChamberContactsReader.district')(function* (id) {
        const chamber = yield* lookups.districtChamber(id)

        return yield* contacts(
          { id: chamber.id, name: chamber.name, shortName: chamber.shortName },
          true,
        )
      }, InfrastructureError.wrap('ChamberContactsReader')),
    })
  }),
)
