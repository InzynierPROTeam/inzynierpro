import { logAndFailInternalServerError } from '~backend/runtime/http/InternalServerError.js'

export const failSessionRead = logAndFailInternalServerError('Could not read the current session.')

export const failLoginSessionsRead = logAndFailInternalServerError('Could not read login sessions.')

export const failUserLock = logAndFailInternalServerError('Could not complete the change.')
