import { logAndFailInternalServerError } from '~api/lib/internal-server-error.js'

export const failBackgroundJobsRead = logAndFailInternalServerError(
  'Could not read the background job.',
)
