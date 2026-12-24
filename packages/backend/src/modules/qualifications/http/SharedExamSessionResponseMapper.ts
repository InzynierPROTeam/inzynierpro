import type { ExamSessionOption as ExamSessionOptionResponse } from '@inzpro/api-contracts/modules/exam-calendar/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'

import type { ExamSessionOption } from '../domain/ExamSession.js'

export const toResponse = (session: ExamSessionOption): ExamSessionOptionResponse => ({
  ...session,
  writtenAt: dateTimeUtcToUtcIsoDateTime(session.writtenAt),
})
