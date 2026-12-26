import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ChamberContactReader } from '../../application/ports/ChamberContactReader.js'
import { makeChamberContactStatements } from './ChamberContactStatements.js'
import { makeExamCalendarLookups } from './ExamCalendarStatements.js'

type Chamber = {
  readonly id: GeneralChamberId | DistrictChamberId
  readonly name: string
  readonly shortName: string
}

const wrap = InfrastructureError.wrap('ChamberContactReader')

export const layer = Layer.effect(
  ChamberContactReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeChamberContactStatements(sql)
    const lookups = makeExamCalendarLookups(sql)

    const contacts = Effect.fnUntraced(function* <T extends Chamber>(
      chamber: T,
      district: boolean,
    ) {
      const owner = { chamberId: chamber.id, district }

      const { offices, phones, emails, websites } = yield* Effect.all(
        {
          offices: statements.findOffices(owner),
          phones: statements.findPhones(owner),
          emails: statements.findEmails(owner),
          websites: statements.findWebsites(owner),
        },
        { concurrency: 'unbounded' },
      )

      return {
        ...chamber,
        offices: offices.map(office => ({
          ...office,
          phones: phones
            .filter(phone => phone.officeId === office.id)
            .map(({ value, label }) => ({ value, label })),
          emails: emails
            .filter(email => email.officeId === office.id)
            .map(({ value, label }) => ({ value, label })),
        })),
        websites,
      }
    })

    return ChamberContactReader.of({
      generalForPath: Effect.fn('Qualifications.SqlChamberContactReader.generalForPath')(function* (
        pathId,
      ) {
        const chamber = yield* statements.findGeneralChamberForPath(pathId)

        return yield* contacts(chamber, false)
      }, wrap),
      district: Effect.fn('Qualifications.SqlChamberContactReader.district')(function* (id) {
        const { name, shortName } = yield* lookups.districtChamber(id)

        return yield* contacts({ id, name, shortName }, true)
      }, wrap),
    })
  }),
)
