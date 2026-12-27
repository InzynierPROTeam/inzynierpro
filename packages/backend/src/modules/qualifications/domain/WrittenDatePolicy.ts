import { DateTime } from 'effect'

type WrittenDate = {
  readonly writtenAt: DateTime.Utc
  readonly isConfirmed: boolean
}

export const announcesWrittenDate = (before: WrittenDate, after: WrittenDate) =>
  !DateTime.Equivalence(before.writtenAt, after.writtenAt) ||
  (!before.isConfirmed && after.isConfirmed)
