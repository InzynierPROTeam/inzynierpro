import { logAndFailInternalServerError } from '~api/lib/internal-server-error.js'

export const failQualificationProcessRead = logAndFailInternalServerError(
  'Could not read the qualification process.',
)
