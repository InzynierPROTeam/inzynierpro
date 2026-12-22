import { logAndFailInternalServerError } from '~backend/runtime/http/InternalServerError.js'

export const failExamCalendarRead = logAndFailInternalServerError('Could not read exam sessions.')

export const failExamCalendarWrite = logAndFailInternalServerError(
  'Could not validate exam sessions.',
)
