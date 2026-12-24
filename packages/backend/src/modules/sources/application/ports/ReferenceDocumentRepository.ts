import type { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { DocumentDetails } from '../../domain/SourceModel.js'

export class ReferenceDocumentRepository extends Context.Service<
  ReferenceDocumentRepository,
  {
    readonly lockEliIdentifier: (
      identifier: EliIdentifier,
    ) => Effect.Effect<void, InfrastructureError>
    readonly create: (
      input: DocumentDetails,
    ) => Effect.Effect<{ readonly id: ReferenceDocumentId }, InfrastructureError>
    readonly edit: (
      input: DocumentDetails & { readonly id: ReferenceDocumentId },
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/sources/ReferenceDocumentRepository') {}
