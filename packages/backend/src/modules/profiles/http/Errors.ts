import { ProfileNotFound } from '@inzpro/api-contracts/modules/profiles/errors'
import { InvalidRequest } from '@inzpro/api-contracts/utils/api-error'
import { profileNameMaxLength } from '@inzpro/domain/modules/profiles/profile'
import { Effect } from 'effect'

export const profileNotFound = Effect.fail(new ProfileNotFound())

export const invalidProfileName = Effect.fail(
  new InvalidRequest({
    message: `The profile name must have 1 to ${profileNameMaxLength} characters after trimming.`,
  }),
)
