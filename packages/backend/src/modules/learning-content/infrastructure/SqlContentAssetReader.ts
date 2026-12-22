import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { ContentAssetReader } from '~backend/modules/learning-content/application/ContentAssetReader.js'
import { toLearningContentReadError } from '~backend/modules/learning-content/application/Errors.js'

import {
  makeContentAssetStatements,
  makeContentAssetLookups,
} from './ContentAssetStatements.js'

export const layer = Layer.effect(
  ContentAssetReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeContentAssetStatements(sql)
    const lookups = makeContentAssetLookups(sql)

    return ContentAssetReader.of({
      locations: Effect.fn('ContentAssetReader.locations')(function* (assetIds) {
        if (assetIds.length === 0) {
          return []
        }

        return yield* statements.findLocations(assetIds)
      }, toLearningContentReadError),
      image: Effect.fn('ContentAssetReader.image')(function* (assetId) {
        const image = yield* lookups.image(assetId).pipe(Effect.catchNoSuchElement)

        return Option.map(image, ({ sizeBytes, ...row }) => ({ ...row, size: sizeBytes }))
      }, toLearningContentReadError),
    })
  }),
)
