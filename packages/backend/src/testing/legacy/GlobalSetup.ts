import { databaseLayerFromConfig } from '@inzpro/db'
import { Effect } from 'effect'

import { seedCatalogue } from '../SeededCatalogue.js'

export default async function setup() {
  await Effect.runPromise(
    seedCatalogue.pipe(Effect.provide(databaseLayerFromConfig), Effect.scoped),
  )
}
