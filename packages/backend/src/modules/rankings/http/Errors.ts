import { logAndFailInternalServerError } from '~backend/runtime/http/InternalServerError.js'

export const failRankingRead = logAndFailInternalServerError('Could not read the ranking.')
