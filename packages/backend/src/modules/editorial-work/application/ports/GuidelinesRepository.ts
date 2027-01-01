import type {
  GuidelinesVersionId,
  GuidelinesVersionNumber,
  GuidelinesKind,
} from '@inzpro/domain/modules/guidelines/guidelines'
import { Context, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { NewGuidelinesVersion } from '../../domain/GuidelinesVersion.js'

export class GuidelinesRepository extends Context.Service<
  GuidelinesRepository,
  {
    readonly latestNumber: (
      kind: GuidelinesKind,
    ) => Effect.Effect<Option.Option<GuidelinesVersionNumber>, InfrastructureError>
    readonly add: (
      version: NewGuidelinesVersion,
    ) => Effect.Effect<GuidelinesVersionId, InfrastructureError>
  }
>()('backend/editorial-work/GuidelinesRepository') {}
