import { Data } from 'effect'
import type { StorageFailure } from '~backend/runtime/StorageFailure.js'
import { wrapCause } from '~backend/runtime/WrapCause.js'

export class ExamCalendarReadError extends Data.TaggedError('ExamCalendarReadError')<{
  readonly cause: StorageFailure
}> {}

export const toExamCalendarReadError = wrapCause(ExamCalendarReadError)

export class ExamCalendarWriteError extends Data.TaggedError('ExamCalendarWriteError')<{
  readonly cause: StorageFailure
}> {}

export const toExamCalendarWriteError = wrapCause(ExamCalendarWriteError)
