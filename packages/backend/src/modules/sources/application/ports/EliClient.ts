import type { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { EliPdfReference, EliPublication } from '../../domain/eli-import/EliPublication.js'
import type { EliUnavailable } from '../../domain/EliErrors.js'

export class EliClient extends Context.Service<
  EliClient,
  {
    readonly publication: (
      identifier: EliIdentifier,
    ) => Effect.Effect<EliPublication, EliUnavailable | InfrastructureError>
    readonly html: (
      identifier: EliIdentifier,
    ) => Effect.Effect<string, EliUnavailable | InfrastructureError>
    readonly pdf: (
      identifier: EliIdentifier,
      reference: EliPdfReference,
    ) => Effect.Effect<Uint8Array, EliUnavailable | InfrastructureError>
  }
>()('backend/sources/EliClient') {}
