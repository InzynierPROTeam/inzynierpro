import { Data } from 'effect'
import type { StorageFailure } from '~backend/runtime/StorageFailure.js'
import { wrapCause } from '~backend/runtime/WrapCause.js'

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
