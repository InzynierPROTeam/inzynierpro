import { Effect } from 'effect'
import * as Search from '~backend/modules/search/layers.js'
import { SearchIndex } from '~backend/modules/search/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { seedCandidates } from './Candidates.js'
import { seedChamberContacts } from './ChamberContacts.js'
import { seedGuidelines } from './Guidelines.js'
import { seedMockExamCatalogue } from './MockExamCatalogue.js'
import { seedOralCatalogue } from './OralCatalogue.js'
import { seedQualificationCatalogue } from './QualificationCatalogueSeed.js'
import { seedQualificationProcess } from './QualificationProcess.js'
import { seedSyllabusCatalogue } from './SyllabusCatalogue.js'
import { seedWrittenCatalogue } from './WrittenCatalogue.js'

export const seedTechnicalCatalogue = Effect.gen(function* () {
  const transaction = yield* Transaction
  yield* transaction.run(
    Effect.gen(function* () {
      const pathIds = yield* seedQualificationCatalogue
      yield* seedChamberContacts
      yield* seedQualificationProcess
      yield* seedWrittenCatalogue(pathIds)
      yield* seedSyllabusCatalogue
      yield* seedOralCatalogue(pathIds)
      yield* seedMockExamCatalogue
      yield* seedGuidelines
      yield* seedCandidates
      yield* SearchIndex.use(index => index.rebuild).pipe(Effect.provide(Search.adapters))
    }),
  )
})
