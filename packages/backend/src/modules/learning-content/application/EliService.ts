import type { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { Context, type Effect, type Option } from 'effect'

import type { EliMetadata } from '../domain/EliDocumentModel.js'
import type { EliReadError } from './Errors.js'

export type EliPdfReference = { readonly name: string; readonly category: string }

export type EliPublication = {
  readonly metadata: EliMetadata
  readonly pdf: Option.Option<EliPdfReference>
}

export class Eli extends Context.Service<
  Eli,
  {
    readonly publication: (identifier: EliIdentifier) => Effect.Effect<EliPublication, EliReadError>
    readonly html: (identifier: EliIdentifier) => Effect.Effect<string, EliReadError>
    readonly pdf: (
      identifier: EliIdentifier,
      reference: EliPdfReference,
    ) => Effect.Effect<Uint8Array, EliReadError>
  }
>()('api/modules/learning-content/Eli') {}
