import { Data } from 'effect'
import type { StorageFailure } from '~api/lib/storage-failure.js'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class NotificationsReadError extends Data.TaggedError('NotificationsReadError')<{
  readonly cause: StorageFailure
}> {}

export const toNotificationsReadError = wrapCause(NotificationsReadError)

export class NotificationsWriteError extends Data.TaggedError('NotificationsWriteError')<{
  readonly cause: StorageFailure
}> {}

export const toNotificationsWriteError = wrapCause(NotificationsWriteError)
