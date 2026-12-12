import {
  ByteSize,
  ContentAssetId,
  ImageDimension,
  ImageMediaType,
  imageMediaTypes,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { Array as Arr, Effect, Layer, Option, Schema } from 'effect'
import { SqlClient } from 'effect/sql'
import { ContentAssetReader } from '~api/modules/learning-content/application/content-asset.reader.js'
import { LearningContentReadError } from '~api/modules/learning-content/application/errors.js'
import { ContentAssetLocation } from '~api/modules/learning-content/domain/learning-content.model.js'

const ImageAssetRow = Schema.Struct({
  id: ContentAssetId,
  mediaType: ImageMediaType,
  width: ImageDimension,
  height: ImageDimension,
  sizeBytes: ByteSize,
})

const readError = (cause: LearningContentReadError['cause']) =>
  Effect.fail(new LearningContentReadError({ cause }))

export const ContentAssetReaderLive = Layer.effect(
  ContentAssetReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    return ContentAssetReader.of({
      locations: Effect.fn('ContentAssetReader.locations')(
        function* (assetIds) {
          if (assetIds.length === 0) {
            return []
          }

          return yield* sql`SELECT id,storage_key FROM content_assets WHERE id IN ${sql.in(assetIds)}`.pipe(
            Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(ContentAssetLocation))),
          )
        },
        Effect.catchTags({ SqlError: readError, SchemaError: readError }),
      ),
      image: Effect.fn('ContentAssetReader.image')(
        function* (assetId) {
          const rows = yield* sql`SELECT id,media_type,width,height,size_bytes FROM content_assets
              WHERE id=${assetId} AND media_type IN ${sql.in(imageMediaTypes)} LIMIT 1`.pipe(
            Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(ImageAssetRow))),
          )

          return Arr.head(rows).pipe(
            Option.map(({ sizeBytes, ...row }) => ({ ...row, size: sizeBytes })),
          )
        },
        Effect.catchTags({ SqlError: readError, SchemaError: readError }),
      ),
    })
  }),
)
