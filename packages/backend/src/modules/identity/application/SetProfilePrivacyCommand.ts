import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'

import { AccountRepository } from './ports/AccountRepository.js'

type Input = {
  readonly userId: UserId
  readonly privateProfile: boolean
}

export const execute = Effect.fn('Identity.SetProfilePrivacyCommand.execute')(function* (
  input: Input,
) {
  const accountRepository = yield* AccountRepository

  return yield* accountRepository.setPrivacy(input.userId, input.privateProfile)
})
