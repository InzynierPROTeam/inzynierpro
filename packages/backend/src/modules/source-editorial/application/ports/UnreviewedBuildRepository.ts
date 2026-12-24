import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { Context, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export type UnreviewedBuild = {
  readonly buildId: EliBuildId
  readonly editionId: DocumentEditionId
  readonly isPublished: boolean
}

export class UnreviewedBuildRepository extends Context.Service<
  UnreviewedBuildRepository,
  {
    readonly lockNext: Effect.Effect<Option.Option<UnreviewedBuild>, InfrastructureError>
  }
>()('api/modules/source-editorial/UnreviewedBuildRepository') {}
