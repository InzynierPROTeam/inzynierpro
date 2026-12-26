import { Effect, Layer } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import * as S3FileStorage from '~backend/runtime/storage/S3FileStorage.js'
import { seedTechnicalCatalogue } from '~backend/seed/TechnicalCatalogue.js'
import { catalogueTestTime, fixedWallClockLayer } from '~backend/testing/Clock.js'

export const seedCatalogue = seedTechnicalCatalogue.pipe(
  Effect.provide(
    Layer.mergeAll(Transaction.layer, S3FileStorage.layer, fixedWallClockLayer(catalogueTestTime)),
  ),
)
