import type { LoginSession as LoginSessionDto } from '@inzpro/api-contracts/modules/identity/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Option } from 'effect'

import type { LoginSession } from '../domain/login-session.model.js'

export const toLoginSessionDto = (session: LoginSession): LoginSessionDto => ({
  ...session,
  userAgent: Option.getOrNull(session.userAgent),
  createdAt: dateTimeUtcToUtcIsoDateTime(session.createdAt),
  expiresAt: dateTimeUtcToUtcIsoDateTime(session.expiresAt),
})
