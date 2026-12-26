import type { UserId } from '@inzpro/domain/modules/identity/user'
import { ProfileName } from '@inzpro/domain/modules/profiles/profile'
import { Effect, Schema } from 'effect'

import { InvalidProfileName } from '../domain/IdentityErrors.js'
import { AccountRepository } from './ports/AccountRepository.js'

type Input = {
  readonly userId: UserId
  readonly name: string
}

export const execute = Effect.fn('Identity.RenameProfileCommand.execute')(function* (input: Input) {
  const accountRepository = yield* AccountRepository

  const name = yield* Schema.decodeEffect(ProfileName)(input.name.trim()).pipe(
    Effect.mapError(() => new InvalidProfileName()),
  )

  return yield* accountRepository.rename(input.userId, name)
})
