import { logAndFailInternalServerError } from '~backend/runtime/http/InternalServerError.js'

export const failBackgroundJobsRead = logAndFailInternalServerError(
  'Could not read the background job.',
)
