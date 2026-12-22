import { logAndFailInternalServerError } from '~backend/runtime/http/InternalServerError.js'

export const failAccountDeletionWrite = logAndFailInternalServerError(
  'Could not delete the account.',
)

export const failAccountSessionsRevocation = logAndFailInternalServerError(
  'Could not sign the account out of its sessions.',
)
