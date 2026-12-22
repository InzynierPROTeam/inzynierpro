import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import type { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { Context, type Effect, type Option } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { EliAmendments } from '../domain/EliBuildModel.js'
import type { EliBuildReport } from '../domain/EliBuildModel.js'

export class EliBuildRepository extends Context.Service<
  EliBuildRepository,
  {
    readonly create: (
      identifier: EliIdentifier,
      amendments: Option.Option<EliAmendments>,
    ) => Effect.Effect<{ readonly id: EliBuildId }, InfrastructureError>
    readonly complete: (
      id: EliBuildId,
      editionId: DocumentEditionId,
      report: EliBuildReport,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('api/modules/learning-content/EliBuildRepository') {}
