import { ProfileNotFound } from '@inzpro/api-contracts/modules/profiles/errors'
import { Effect } from 'effect'

export const profileNotFound = Effect.fail(new ProfileNotFound())
