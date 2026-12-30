import type {
  GuidelinesKind,
  GuidelinesVersionNumber,
} from '@inzpro/domain/modules/guidelines/guidelines'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Option } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { GuidelinesVersionNotFound } from '../EditorialWorkApplicationErrors.js'
import { GuidelinesReader } from '../ports/GuidelinesReader.js'

type Input = {
  readonly kind: GuidelinesKind
  readonly actorId: UserId
  readonly number: Option.Option<GuidelinesVersionNumber>
}

export const execute = Effect.fn('EditorialWork.GetGuidelinesQuery.execute')(function* ({
  actorId,
  kind,
  number,
}: Input) {
  const staffAccess = yield* StaffAccess
  const guidelinesReader = yield* GuidelinesReader

  yield* staffAccess.requireContentAccess(actorId)

  const version = Option.isSome(number)
    ? yield* guidelinesReader.find({ kind, number: number.value })
    : yield* guidelinesReader.findLatest(kind)

  if (Option.isNone(version)) {
    return yield* new GuidelinesVersionNotFound()
  }

  return version.value
})
