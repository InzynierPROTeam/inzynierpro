import { Effect, Layer } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import * as LearningContent from '~api/modules/learning-content/layers.js'
import { seedTechnicalCatalogue } from '~api/seed/technical-catalogue.js'
import { catalogueTestTime, fixedWallClockLayer } from '~api/test/clock.js'

export const seedCatalogue = seedTechnicalCatalogue.pipe(
  Effect.provide(
    Layer.mergeAll(
      Transaction.layer,
      LearningContent.storage,
      fixedWallClockLayer(catalogueTestTime),
    ),
  ),
)
