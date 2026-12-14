import { Data } from 'effect'
import type { StorageFailure } from '~api/lib/storage-failure.js'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class ExamCalendarReadError extends Data.TaggedError('ExamCalendarReadError')<{
  readonly cause: StorageFailure
}> {}

export const toExamCalendarReadError = wrapCause(ExamCalendarReadError)

export class ExamCalendarWriteError extends Data.TaggedError('ExamCalendarWriteError')<{
  readonly cause: StorageFailure
}> {}

export const toExamCalendarWriteError = wrapCause(ExamCalendarWriteError)
