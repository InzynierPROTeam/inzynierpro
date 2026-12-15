import { Effect } from 'effect'
import { Transaction } from '~api/lib/transaction.js'

import { seedChamberContacts } from './chamber-contacts.js'
import { seedMockExamCatalogue } from './mock-exam-catalogue.js'
import { seedOralCatalogue } from './oral-catalogue.js'
import { seedQualificationCatalogue } from './qualification-catalogue-seed.js'
import { seedQualificationProcess } from './qualification-process.js'
import { seedWrittenCatalogue } from './written-catalogue.js'

export const seedTechnicalCatalogue = Effect.gen(function* () {
  const transaction = yield* Transaction
  yield* transaction.run(
    Effect.gen(function* () {
      const pathIds = yield* seedQualificationCatalogue
      yield* seedChamberContacts
      yield* seedQualificationProcess
      yield* seedWrittenCatalogue(pathIds)
      yield* seedOralCatalogue(pathIds)
      yield* seedMockExamCatalogue
    }),
  )
})
