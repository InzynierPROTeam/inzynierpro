import type { ManagedExamSession } from '@inzpro/api-contracts/modules/admin-chambers/responses'
import type { UtcIsoDateTime } from '@inzpro/domain/common/date-time'

export const upcomingSession = (sessions: ReadonlyArray<ManagedExamSession>, now: UtcIsoDateTime) =>
  sessions
    .filter(session => session.writtenAt >= now)
    .toSorted((first, second) => first.writtenAt.localeCompare(second.writtenAt))[0] ??
  sessions.toSorted((first, second) => second.writtenAt.localeCompare(first.writtenAt))[0]
