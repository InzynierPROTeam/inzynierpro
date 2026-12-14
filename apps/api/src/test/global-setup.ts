import { databaseLayerFromConfig } from '@inzpro/db'
import { Effect, Layer } from 'effect'
import * as LearningContent from '~api/modules/learning-content/layers.js'
import { seedTechnicalCatalogue } from '~api/seed/technical-catalogue.js'

import { catalogueTestTime, fixedWallClockLayer } from './clock.js'

export default async function setup() {
  await Effect.runPromise(
    seedTechnicalCatalogue.pipe(
      Effect.provide(
        Layer.mergeAll(
          databaseLayerFromConfig,
          LearningContent.storage,
          fixedWallClockLayer(catalogueTestTime),
        ),
      ),
      Effect.scoped,
    ),
  )
}
