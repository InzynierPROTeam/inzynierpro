import { Data } from 'effect'
import type { StorageFailure } from '~api/lib/storage-failure.js'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class StudyReadError extends Data.TaggedError('StudyReadError')<{
  readonly cause: StorageFailure
}> {}

export const toStudyReadError = wrapCause(StudyReadError)

export class StudyWriteError extends Data.TaggedError('StudyWriteError')<{
  readonly cause: StorageFailure
}> {}

export const toStudyWriteError = wrapCause(StudyWriteError)

export class QuestionNoteWriteError extends Data.TaggedError('QuestionNoteWriteError')<{
  readonly reason: string
}> {}
