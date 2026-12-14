import { Array as Arr, Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { ChamberContactsRepository } from '~api/modules/exam-calendar/application/chamber-contacts.repository.js'
import { toExamCalendarWriteError } from '~api/modules/exam-calendar/application/errors.js'

import { makeChamberContactStatements } from './chamber-contacts.statements.postgres.js'

export const ChamberContactsRepositoryLive = Layer.effect(
  ChamberContactsRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeChamberContactStatements(sql)

    return ChamberContactsRepository.of({
      createOffice: Effect.fn('ChamberContactsRepository.createOffice')(function* ({
        phones,
        emails,
        ...office
      }) {
        const { id } = yield* statements.addOffice(office)

        const contactRows = (contacts: typeof phones) =>
          contacts.map((contact, index) => ({ officeId: id, sortOrder: index, ...contact }))

        const phoneRows = contactRows(phones)
        const emailRows = contactRows(emails)

        if (Arr.isReadonlyArrayNonEmpty(phoneRows)) {
          yield* statements.addPhones(phoneRows)
        }

        if (Arr.isReadonlyArrayNonEmpty(emailRows)) {
          yield* statements.addEmails(emailRows)
        }

        return id
      }, toExamCalendarWriteError),
      createWebsite: Effect.fn('ChamberContactsRepository.createWebsite')(function* (website) {
        const { id } = yield* statements.addWebsite(website)

        return id
      }, toExamCalendarWriteError),
    })
  }),
)
