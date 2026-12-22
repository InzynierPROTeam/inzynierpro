import { logAndFailInternalServerError } from '~backend/runtime/http/InternalServerError.js'

export const failXpRead = logAndFailInternalServerError('Could not read learning XP.')
export const failXpWrite = logAndFailInternalServerError('Could not award learning XP.')
