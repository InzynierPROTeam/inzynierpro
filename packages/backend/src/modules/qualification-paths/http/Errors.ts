import { logAndFailInternalServerError } from '~backend/runtime/http/InternalServerError.js'

export const failQualificationPathsRead = logAndFailInternalServerError(
  'Could not read qualification paths.',
)

export const failQualificationPathsWrite = logAndFailInternalServerError(
  'Could not validate qualification paths.',
)
