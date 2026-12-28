import type { GuidelinesVersionNumber } from '@inzpro/domain/modules/guidelines/guidelines'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Option } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { GuidelinesVersionNotFound } from '../EditorialWorkApplicationErrors.js'
import { GuidelinesReader } from '../ports/GuidelinesReader.js'

type Input = {
  readonly actorId: UserId
  readonly number: Option.Option<GuidelinesVersionNumber>
}

export const execute = Effect.fn('EditorialWork.GetGuidelinesQuery.execute')(function* ({
  actorId,
  number,
}: Input) {
  const staffAccess = yield* StaffAccess
  const guidelinesReader = yield* GuidelinesReader

  yield* staffAccess.requireContentAccess(actorId)

  const version = Option.isSome(number)
    ? yield* guidelinesReader.find(number.value)
    : yield* guidelinesReader.findLatest

  if (Option.isNone(version)) {
    return yield* new GuidelinesVersionNotFound()
  }

  return version.value
})
