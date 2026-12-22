import type { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import { Context, type Effect } from 'effect'
import type { ContentUpload } from '~backend/modules/learning-content/domain/ContentUploadModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class ContentUploadRepository extends Context.Service<
  ContentUploadRepository,
  {
    readonly trackStorageWrite: (upload: ContentUpload) => Effect.Effect<void, InfrastructureError>
    readonly create: (upload: ContentUpload) => Effect.Effect<void, InfrastructureError>
    readonly lock: (assetId: ContentAssetId) => Effect.Effect<void, InfrastructureError>
    readonly remove: (assetId: ContentAssetId) => Effect.Effect<void, InfrastructureError>
  }
>()('api/modules/learning-content/ContentUploadRepository') {}
