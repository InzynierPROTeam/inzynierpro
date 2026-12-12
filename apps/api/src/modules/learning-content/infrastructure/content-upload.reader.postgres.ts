import { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import { Array as Arr, DateTime, Effect, Layer, Schema } from 'effect'
import { SqlClient } from 'effect/sql'
import { ContentUploadReader } from '~api/modules/learning-content/application/content-upload.reader.js'
import { LearningContentReadError } from '~api/modules/learning-content/application/errors.js'

const UploadRow = Schema.Struct({
  id: ContentAssetId,
  createdAt: Schema.DateTimeUtcFromDate,
})

const StaleUploadRow = Schema.Struct({ id: ContentAssetId, isRecorded: Schema.Boolean })

const readError = (cause: LearningContentReadError['cause']) =>
  Effect.fail(new LearningContentReadError({ cause }))

export const ContentUploadReaderLive = Layer.effect(
  ContentUploadReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    return ContentUploadReader.of({
      find: Effect.fn('ContentUploadReader.find')(
        function* (assetId) {
          const rows =
            yield* sql`SELECT id,created_at FROM content_uploads WHERE id=${assetId} LIMIT 1`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(UploadRow))),
            )

          return Arr.head(rows)
        },
        Effect.catchTags({ SqlError: readError, SchemaError: readError }),
      ),
      createdBefore: Effect.fn('ContentUploadReader.createdBefore')(
        function* (cutoff, limit) {
          const until = DateTime.formatIso(cutoff)

          return yield* sql`SELECT u.id, a.id IS NOT NULL AS is_recorded FROM content_uploads u
              LEFT JOIN content_assets a ON a.id=u.id
              WHERE u.created_at<=${until}
              ORDER BY u.created_at, u.id
              LIMIT ${limit}`.pipe(
            Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(StaleUploadRow))),
          )
        },
        Effect.catchTags({ SqlError: readError, SchemaError: readError }),
      ),
    })
  }),
)
