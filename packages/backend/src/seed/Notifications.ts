import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { reportResolvedNotification } from '@inzpro/domain/modules/notifications/notification'
import { AppReportId } from '@inzpro/domain/modules/submissions/app-report'
import { QuestionReportId } from '@inzpro/domain/modules/submissions/question-report'
import {
  appReportSubmission,
  EditorReply,
  questionReportSubmission,
  rejectedSubmission,
  resolvedSubmission,
  SubmissionResolution,
} from '@inzpro/domain/modules/submissions/submission'
import { Layer } from 'effect'
import { DateTime, Effect, Schema } from 'effect'
import { SqlClient } from 'effect/sql'
import { BadgeNotificationsService } from '~backend/modules/notifications/application/BadgeNotificationsService.js'
import { ReportResolvedNotificationsService } from '~backend/modules/notifications/application/ReportResolvedNotificationsService.js'
import * as NotificationsRepositoryPostgres from '~backend/modules/notifications/infrastructure/SqlNotificationsRepository.js'
import * as Notifications from '~backend/modules/notifications/layers.js'

const Presence = Schema.Tuple([Schema.Struct({ present: Schema.Boolean })])

const resolutionColumns = {
  status: SubmissionResolution,
  editorReply: Schema.OptionFromNullOr(EditorReply),
  createdAt: DateTimeUtc,
}

const ResolvedReportRow = Schema.Union([
  Schema.Struct({
    type: Schema.Literal(questionReportSubmission),
    id: QuestionReportId,
    ...resolutionColumns,
  }),
  Schema.Struct({
    type: Schema.Literal(appReportSubmission),
    id: AppReportId,
    ...resolutionColumns,
  }),
])

const EarnedBadgeRow = Schema.Struct({ badgeCode: BadgeCode, awardedAt: DateTimeUtc })

export const seedDemoBadgeNotifications = Effect.fn('Seed.seedDemoBadgeNotifications')(function* (
  userId: UserId,
) {
  const sql = yield* SqlClient.SqlClient

  const [notifications] =
    yield* sql`SELECT EXISTS (SELECT 1 FROM notifications WHERE user_id=${userId}) AS present`.pipe(
      Effect.flatMap(Schema.decodeUnknownEffect(Presence)),
    )

  if (notifications.present) {
    return
  }

  const badges =
    yield* sql`SELECT badge_code,awarded_at FROM xp_events WHERE user_id=${userId} AND badge_code IS NOT NULL ORDER BY awarded_at`.pipe(
      Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(EarnedBadgeRow))),
    )

  yield* Effect.forEach(badges, badge =>
    BadgeNotificationsService.use(badgeNotificationsService =>
      badgeNotificationsService.notifyBadgeEarned(userId, badge.badgeCode, badge.awardedAt),
    ),
  ).pipe(
    Effect.provide(
      Notifications.services.pipe(Layer.provide(NotificationsRepositoryPostgres.layer)),
    ),
  )
})

export const seedDemoReportResolvedNotifications = Effect.fn(
  'Seed.seedDemoReportResolvedNotifications',
)(function* (userId: UserId) {
  const sql = yield* SqlClient.SqlClient

  const [notifications] =
    yield* sql`SELECT EXISTS (SELECT 1 FROM notifications WHERE user_id=${userId} AND kind=${reportResolvedNotification}) AS present`.pipe(
      Effect.flatMap(Schema.decodeUnknownEffect(Presence)),
    )

  if (notifications.present) {
    return
  }

  const reports =
    yield* sql`SELECT ${questionReportSubmission} AS type,id,status,editor_reply,created_at FROM question_reports WHERE user_id=${userId} AND status IN (${resolvedSubmission},${rejectedSubmission})
 UNION ALL SELECT ${appReportSubmission} AS type,id,status,editor_reply,created_at FROM app_reports WHERE user_id=${userId} AND status IN (${resolvedSubmission},${rejectedSubmission})
 ORDER BY created_at`.pipe(
      Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(ResolvedReportRow))),
    )

  yield* Effect.forEach(reports, ({ createdAt, ...submission }) =>
    ReportResolvedNotificationsService.use(reportResolvedNotificationsService =>
      reportResolvedNotificationsService.notifyReportResolved(
        userId,
        submission,
        DateTime.add(createdAt, { days: 1 }),
      ),
    ),
  ).pipe(
    Effect.provide(
      Notifications.services.pipe(Layer.provide(NotificationsRepositoryPostgres.layer)),
    ),
  )
})
