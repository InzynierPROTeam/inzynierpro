import { logAndFailInternalServerError } from '~backend/runtime/http/InternalServerError.js'

export const failStreakRead = logAndFailInternalServerError('Could not read the streak.')

export const failStreakWrite = logAndFailInternalServerError('Could not record the streak.')
