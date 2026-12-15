import { databaseLayerFromConfig } from '@inzpro/db'
import { Effect, Layer } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import * as LearningContent from '~api/modules/learning-content/layers.js'
import { seedTechnicalCatalogue } from '~api/seed/technical-catalogue.js'

import { catalogueTestTime, fixedWallClockLayer } from './clock.js'

export default async function setup() {
  await Effect.runPromise(
    seedTechnicalCatalogue.pipe(
      Effect.provide(
        Layer.mergeAll(
          Transaction.layer,
          LearningContent.storage,
          fixedWallClockLayer(catalogueTestTime),
        ).pipe(Layer.provideMerge(databaseLayerFromConfig)),
      ),
      Effect.scoped,
    ),
  )
}
