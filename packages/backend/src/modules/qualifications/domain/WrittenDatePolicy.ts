import { warsawStartOfDay } from '@inzpro/utils/date'
import { DateTime } from 'effect'

type WrittenDate = {
  readonly writtenAt: DateTime.Utc
  readonly isConfirmed: boolean
}

export const announcesWrittenDate = (before: WrittenDate, after: WrittenDate) =>
  !DateTime.Equivalence(warsawStartOfDay(before.writtenAt), warsawStartOfDay(after.writtenAt)) ||
  (!before.isConfirmed && after.isConfirmed)
