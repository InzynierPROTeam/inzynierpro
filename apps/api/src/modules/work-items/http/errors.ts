import { WorkConflict } from '@inzpro/api-contracts/modules/work-items/errors'
import { Effect } from 'effect'
import { logAndFailInternalServerError } from '~api/lib/internal-server-error.js'

export const failWork = logAndFailInternalServerError('Could not process work item.')

export const workConflict = Effect.fail(
  new WorkConflict({ type: 'work_conflict', message: 'The work item cannot be changed.' }),
)
