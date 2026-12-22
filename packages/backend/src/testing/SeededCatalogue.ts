import { Effect, Layer } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import * as LearningContent from '~backend/modules/learning-content/layers.js'
import { seedTechnicalCatalogue } from '~backend/seed/TechnicalCatalogue.js'
import { catalogueTestTime, fixedWallClockLayer } from '~backend/testing/Clock.js'

export const seedCatalogue = seedTechnicalCatalogue.pipe(
  Effect.provide(
    Layer.mergeAll(
      Transaction.layer,
      LearningContent.storage,
      fixedWallClockLayer(catalogueTestTime),
    ),
  ),
)
