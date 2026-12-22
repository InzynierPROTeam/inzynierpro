import { logAndFailInternalServerError } from '~api/lib/internal-server-error.js'

export const failAccountDeletionWrite = logAndFailInternalServerError(
  'Could not delete the account.',
)

export const failAccountSessionsRevocation = logAndFailInternalServerError(
  'Could not sign the account out of its sessions.',
)
