import { databaseLayerFromConfig } from '@inzpro/db'
import { Effect } from 'effect'

import { seedCatalogue } from './harness/seeded-catalogue.js'

export default async function setup() {
  await Effect.runPromise(
    seedCatalogue.pipe(Effect.provide(databaseLayerFromConfig), Effect.scoped),
  )
}
