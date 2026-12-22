import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import {
  MaterialUpdateId,
  newQuestion,
  updatedQuestion,
} from '@inzpro/domain/modules/material-updates/material-update'
import { materialUpdateNotification } from '@inzpro/domain/modules/notifications/notification'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Layer } from 'effect'
import { Array as Arr, DateTime, Effect, Option, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { SqlClient } from 'effect/sql'
import type { ChangedQuestion } from '~backend/modules/material-updates/domain/MaterialUpdateModel.js'
import { noticeCounts } from '~backend/modules/material-updates/domain/MaterialUpdateRules.js'
import { MaterialUpdateNotificationsService } from '~backend/modules/notifications/application/MaterialUpdateNotificationsService.js'
import * as NotificationsRepositoryPostgres from '~backend/modules/notifications/infrastructure/SqlNotificationsRepository.js'
import * as Notifications from '~backend/modules/notifications/layers.js'

const Presence = Schema.Tuple([Schema.Struct({ present: Schema.Boolean })])

const PathQuestion = Schema.Struct({ questionId: WrittenQuestionId })

const StartedMaterialUpdate = Schema.Tuple([
  Schema.Struct({ id: MaterialUpdateId, changesUntil: DateTimeUtc }),
])

const updatedQuestionCount = 3

export const seedDemoMaterialUpdateNotice = Effect.fn('Seed.seedDemoMaterialUpdateNotice')(
  function* (userId: UserId, pathId: QualificationPathId, now: DateTime.Utc) {
    const sql = yield* SqlClient.SqlClient

    const [notice] =
      yield* sql`SELECT EXISTS (SELECT 1 FROM notifications WHERE user_id=${userId} AND kind=${materialUpdateNotification}) AS present`.pipe(
        Effect.flatMap(Schema.decodeUnknownEffect(Presence)),
      )

    if (notice.present) {
      return
    }

    const questions =
      yield* sql`SELECT q.id AS question_id FROM path_questions pq JOIN written_questions q ON q.id=pq.question_id
 JOIN question_revisions r ON r.id=q.current_revision_id AND r.published_at IS NOT NULL AND r.withdrawn_at IS NULL
 WHERE pq.qualification_path_id=${pathId} ORDER BY q.id LIMIT ${updatedQuestionCount + 1}`.pipe(
        Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(PathQuestion))),
      )

    const changes = questions.map(({ questionId }, index): ChangedQuestion<WrittenQuestionId> => ({
      questionId,
      change: index < updatedQuestionCount ? updatedQuestion : newQuestion,
    }))

    if (!Arr.isReadonlyArrayNonEmpty(changes)) {
      return
    }

    const [materialUpdate] =
      yield* sql`INSERT INTO material_updates (qualification_path_id,run_id,changes_from,changes_until)
 VALUES (${pathId},${SecureRandom.uuidV7Unsafe()},${DateTime.formatIso(DateTime.subtract(now, { days: 1 }))},${DateTime.formatIso(now)})
 RETURNING id,changes_until`.pipe(Effect.flatMap(Schema.decodeUnknownEffect(StartedMaterialUpdate)))

    yield* sql`INSERT INTO material_update_written_questions ${sql.insert(
      Arr.map(changes, ({ questionId, change }) => ({
        materialUpdateId: materialUpdate.id,
        questionId,
        change,
      })),
    )}`

    yield* Option.match(noticeCounts({ written: changes, oral: [] }, writtenExamAccess), {
      onNone: () => Effect.void,
      onSome: counts =>
        MaterialUpdateNotificationsService.use(materialUpdateNotificationsService =>
          materialUpdateNotificationsService.notifyMaterialUpdate(
            [userId],
            { materialUpdateId: materialUpdate.id, qualificationPathId: pathId, ...counts },
            materialUpdate.changesUntil,
          ),
        ).pipe(
          Effect.provide(
            Notifications.services.pipe(Layer.provide(NotificationsRepositoryPostgres.layer)),
          ),
        ),
    })
  },
)

const NoticeRecipient = Schema.Struct({ userId: UserId })

export const seedMaterialUpdateNoticesForEmailDomain = Effect.fn(
  'Seed.seedMaterialUpdateNoticesForEmailDomain',
)(function* (pathId: QualificationPathId, emailDomain: string, now: DateTime.Utc) {
  const sql = yield* SqlClient.SqlClient
  const addresses = `%@${emailDomain}`

  const recipients =
    yield* sql`SELECT up.user_id FROM user_qualification_paths up JOIN users u ON u.id=up.user_id
 WHERE up.qualification_path_id=${pathId} AND up.archived_at IS NULL AND u.email LIKE ${addresses}
 AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n.user_id=up.user_id AND n.kind=${materialUpdateNotification})`.pipe(
      Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(NoticeRecipient))),
    )

  yield* Effect.forEach(recipients, ({ userId }) =>
    seedDemoMaterialUpdateNotice(userId, pathId, now),
  )
})
