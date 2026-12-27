import { districtChamberOwner } from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ManagedContactReader } from '../../application/ports/ManagedContactReader.js'
import { makeManagedContactStatements } from './ManagedContactStatements.js'

export const layer = Layer.effect(
  ManagedContactReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeManagedContactStatements(sql)

    return ManagedContactReader.of({
      contacts: Effect.fn('Qualifications.SqlManagedContactReader.contacts')(function* (owner) {
        const request = { chamberId: owner.id, district: owner.kind === districtChamberOwner }

        const { offices, phones, emails, websites } = yield* Effect.all(
          {
            offices: statements.findOffices(request),
            phones: statements.findPhones(request),
            emails: statements.findEmails(request),
            websites: statements.findWebsites(request),
          },
          { concurrency: 'unbounded' },
        )

        return {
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
      }, InfrastructureError.wrap('ManagedContactReader')),
    })
  }),
)
