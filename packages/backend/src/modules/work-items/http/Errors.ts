import { WorkConflict } from '@inzpro/api-contracts/modules/work-items/errors'
import { Effect } from 'effect'

export const workConflict = Effect.fail(new WorkConflict())
