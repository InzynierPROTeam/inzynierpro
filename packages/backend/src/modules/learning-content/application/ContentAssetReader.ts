import type { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import { Context, type Effect, type Option } from 'effect'
import type { ImageAsset } from '~backend/modules/learning-content/domain/ContentUploadModel.js'
import type { ContentAssetLocation } from '~backend/modules/learning-content/domain/LearningContentModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class ContentAssetReader extends Context.Service<
  ContentAssetReader,
  {
    readonly locations: (
      assetIds: ReadonlyArray<ContentAssetId>,
    ) => Effect.Effect<ReadonlyArray<ContentAssetLocation>, InfrastructureError>
    readonly image: (
      assetId: ContentAssetId,
    ) => Effect.Effect<Option.Option<ImageAsset>, InfrastructureError>
  }
>()('api/modules/learning-content/ContentAssetReader') {}
