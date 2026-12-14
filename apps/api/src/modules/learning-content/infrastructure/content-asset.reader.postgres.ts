import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { ContentAssetReader } from '~api/modules/learning-content/application/content-asset.reader.js'
import { toLearningContentReadError } from '~api/modules/learning-content/application/errors.js'

import { makeContentAssetStatements } from './content-asset.statements.postgres.js'

export const ContentAssetReaderLive = Layer.effect(
  ContentAssetReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeContentAssetStatements(sql)

    return ContentAssetReader.of({
      locations: Effect.fn('ContentAssetReader.locations')(function* (assetIds) {
        if (assetIds.length === 0) {
          return []
        }

        return yield* statements.findLocations(assetIds)
      }, toLearningContentReadError),
      image: Effect.fn('ContentAssetReader.image')(function* (assetId) {
        const image = yield* statements.findImage(assetId)

        return Option.map(image, ({ sizeBytes, ...row }) => ({ ...row, size: sizeBytes }))
      }, toLearningContentReadError),
    })
  }),
)
