import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { XpReason } from '@inzpro/domain/modules/learning-xp/xp-reason'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { Model } from 'effect/schema'
import * as Table from '~backend/database/Table.js'
import { xpPeriodKinds } from '~backend/modules/learning-xp/domain/LearningXpModel.js'

class XpEventRow extends Model.Class<XpEventRow>('api/database/XpEventRow')({
  userId: UserId,
  awardKey: Schema.String,
  amount: LearningXp,
  reason: XpReason,
  badgeCode: Model.FieldOption(BadgeCode),
  awardedAt: DateTimeUtc,
  qualificationPathId: QualificationPathId,
  examSessionId: ExamSessionId,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class UserPeriodXpRow extends Model.Class<UserPeriodXpRow>('api/database/UserPeriodXpRow')({
  userId: UserId,
  periodKind: Schema.Literals(xpPeriodKinds),
  periodKey: Schema.String,
  total: LearningXp,
  reachedAt: DateTimeUtc,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

export const xpEvents = Table.make('xp_events', XpEventRow)

export const userPeriodXp = Table.make('user_period_xp', UserPeriodXpRow)
