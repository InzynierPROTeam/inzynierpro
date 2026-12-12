import { DateTime, Effect, Layer } from 'effect'
import { SqlClient, type SqlError } from 'effect/sql'
import { ContentUploadRepository } from '~api/modules/learning-content/application/content-upload.repository.js'
import { LearningContentWriteError } from '~api/modules/learning-content/application/errors.js'

const writeError = Effect.mapError(
  (cause: SqlError.SqlError) => new LearningContentWriteError({ cause }),
)

export const ContentUploadRepositoryLive = Layer.effect(
  ContentUploadRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    return ContentUploadRepository.of({
      create: Effect.fn('ContentUploadRepository.create')(({ id, createdAt }) => {
        const createdAtIso = DateTime.formatIso(createdAt)

        return sql`INSERT INTO content_uploads (id,created_at) VALUES (${id},${createdAtIso})`.pipe(
          Effect.asVoid,
          writeError,
        )
      }),
      lock: Effect.fn('ContentUploadRepository.lock')(assetId =>
        sql`SELECT id FROM content_uploads WHERE id=${assetId} FOR UPDATE`.pipe(
          Effect.asVoid,
          writeError,
        ),
      ),
      remove: Effect.fn('ContentUploadRepository.remove')(assetId =>
        sql`DELETE FROM content_uploads WHERE id=${assetId}`.pipe(Effect.asVoid, writeError),
      ),
    })
  }),
)
