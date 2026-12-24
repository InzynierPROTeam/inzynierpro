import { describe, expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { profileNameMaxLength } from '@inzpro/domain/modules/profiles/profile'
import { Effect, Layer } from 'effect'

import { InvalidProfileName } from '../domain/IdentityErrors.js'
import { AccountRepository } from './ports/AccountRepository.js'
import * as RenameProfileCommand from './RenameProfileCommand.js'

const userId = UserId.make('0190a000-0000-7000-8000-000000000001')
const longest = 'a'.repeat(profileNameMaxLength)

const accounts = Layer.mock(AccountRepository)({
  rename: (_userId, name) => Effect.succeed({ name, privateProfile: true }),
})

describe('RenameProfileCommand', () => {
  it.effect.each([
    { given: '  Jan Kowalski  ', stored: 'Jan Kowalski' },
    { given: ` ${longest} `, stored: longest },
  ])('stores "$stored" for "$given"', ({ given, stored }) =>
    Effect.gen(function* () {
      expect(yield* RenameProfileCommand.execute({ userId, name: given })).toEqual({
        name: stored,
        privateProfile: true,
      })
    }).pipe(Effect.provide(accounts)),
  )

  it.effect.each([
    { name: 'an empty name', given: '' },
    { name: 'a name of whitespace only', given: '   ' },
    { name: 'a name over the maximum length', given: `${longest}a` },
  ])('refuses $name without writing', ({ given }) =>
    Effect.gen(function* () {
      expect(yield* Effect.flip(RenameProfileCommand.execute({ userId, name: given }))).toEqual(
        new InvalidProfileName(),
      )
    }).pipe(Effect.provide(Layer.mock(AccountRepository)({}))),
  )
})
