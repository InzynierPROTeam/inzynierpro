import { logAndFailInternalServerError } from '~api/lib/internal-server-error.js'

export const failSessionRead = logAndFailInternalServerError('Could not read the current session.')
