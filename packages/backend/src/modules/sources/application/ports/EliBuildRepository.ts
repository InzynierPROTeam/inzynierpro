import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import type { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { Context, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { RecordedWarning } from '../../domain/editions/BuildWarningRules.js'
import type {
  EliAmendments,
  EliBuildFailureReason,
  EliBuildReport,
} from '../../domain/EliBuildModel.js'

type Write = Effect.Effect<void, InfrastructureError>

export class EliBuildRepository extends Context.Service<
  EliBuildRepository,
  {
    readonly create: (input: {
      readonly actorId: UserId
      readonly identifier: EliIdentifier
      readonly amendments: Option.Option<EliAmendments>
    }) => Effect.Effect<{ readonly id: EliBuildId }, InfrastructureError>
    readonly complete: (
      id: EliBuildId,
      editionId: DocumentEditionId,
      report: EliBuildReport,
    ) => Write
    readonly recordFailure: (id: EliBuildId, reason: EliBuildFailureReason) => Write
    readonly removeEditionBuilds: (editionId: DocumentEditionId) => Write
    readonly updateWarnings: (warnings: ReadonlyArray<RecordedWarning>) => Write
  }
>()('backend/sources/EliBuildRepository') {}
