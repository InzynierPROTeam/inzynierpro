import { Effect } from 'effect'
import { testDatabaseLayer } from '~backend/testing/DatabaseLayer.js'

import { seedCatalogue } from '../SeededCatalogue.js'

export default async function setup() {
  await Effect.runPromise(seedCatalogue.pipe(Effect.provide(testDatabaseLayer), Effect.scoped))
}
