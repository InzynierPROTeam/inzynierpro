import type { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import { Context, type Effect, type Option } from 'effect'
import type { ImageAsset } from '~api/modules/learning-content/domain/content-upload.model.js'
import type { ContentAssetLocation } from '~api/modules/learning-content/domain/learning-content.model.js'

import type { LearningContentReadError } from './errors.js'

export class ContentAssetReader extends Context.Service<
  ContentAssetReader,
  {
    readonly locations: (
      assetIds: ReadonlyArray<ContentAssetId>,
    ) => Effect.Effect<ReadonlyArray<ContentAssetLocation>, LearningContentReadError>
    readonly image: (
      assetId: ContentAssetId,
    ) => Effect.Effect<Option.Option<ImageAsset>, LearningContentReadError>
  }
>()('api/modules/learning-content/ContentAssetReader') {}
