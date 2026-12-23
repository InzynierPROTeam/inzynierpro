import { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { Schema } from 'effect'

export class EliUnavailable extends Schema.TaggedError<
  EliUnavailable,
  { readonly brand: unique symbol }
>()('EliUnavailable', { identifier: EliIdentifier, cause: Schema.Defect() }) {}
