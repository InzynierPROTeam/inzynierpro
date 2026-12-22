import { Data } from 'effect'
import type { StorageFailure } from '~backend/runtime/StorageFailure.js'
import { wrapCause } from '~backend/runtime/WrapCause.js'

export class NotificationsReadError extends Data.TaggedError('NotificationsReadError')<{
  readonly cause: StorageFailure
}> {}

export const toNotificationsReadError = wrapCause(NotificationsReadError)

export class NotificationsWriteError extends Data.TaggedError('NotificationsWriteError')<{
  readonly cause: StorageFailure
}> {}

export const toNotificationsWriteError = wrapCause(NotificationsWriteError)
