import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type {
  EliBuildId,
  EliBuildWarningKind,
} from '@inzpro/domain/modules/learning-content/eli-build'
import type { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { Context, type Effect, type Option } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { RecordedWarning } from '../../domain/editions/BuildWarningRules.js'
import type { EliAmendments, EliBuild } from '../../domain/EliBuildModel.js'

export class EliBuildReader extends Context.Service<
  EliBuildReader,
  {
    readonly find: (id: EliBuildId) => Effect.Effect<Option.Option<EliBuild>, InfrastructureError>
    readonly latest: (
      identifier: EliIdentifier,
      amendments: Option.Option<EliAmendments>,
    ) => Effect.Effect<Option.Option<EliBuild>, InfrastructureError>
    readonly firstEditionBuild: (
      editionId: DocumentEditionId,
    ) => Effect.Effect<Option.Option<EliBuildId>, InfrastructureError>
    readonly editionWarnings: (
      editionId: DocumentEditionId,
    ) => Effect.Effect<ReadonlyArray<RecordedWarning>, InfrastructureError>
    readonly hasOpenWarning: (
      editionId: DocumentEditionId,
      kind: Option.Option<typeof EliBuildWarningKind.Type>,
    ) => Effect.Effect<boolean, InfrastructureError>
  }
>()('backend/sources/EliBuildReader') {}
