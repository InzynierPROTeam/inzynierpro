import type {
  GuidelinesKind,
  GuidelinesVersionNumber,
} from '@inzpro/domain/modules/guidelines/guidelines'
import { Context, Effect, Layer, Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { GuidelinesReader } from '../ports/GuidelinesReader.js'

export class GuidelinesVersions extends Context.Service<
  GuidelinesVersions,
  {
    readonly exists: (key: {
      readonly kind: GuidelinesKind
      readonly number: GuidelinesVersionNumber
    }) => Effect.Effect<boolean, InfrastructureError>
  }
>()('backend/editorial-work/GuidelinesVersions') {
  static readonly layer = Layer.effect(
    GuidelinesVersions,
    Effect.gen(function* () {
      const guidelinesReader = yield* GuidelinesReader

      return GuidelinesVersions.of({
        exists: Effect.fn('EditorialWork.GuidelinesVersions.exists')(function* ({ kind, number }) {
          return Option.isSome(yield* guidelinesReader.find({ kind, number }))
        }),
      })
    }),
  )
}
