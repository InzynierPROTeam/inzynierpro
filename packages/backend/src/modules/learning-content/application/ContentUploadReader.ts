import type { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import { Context, type DateTime, type Effect, type Option } from 'effect'
import type {
  ContentUpload,
  StaleContentUpload,
} from '~api/modules/learning-content/domain/content-upload.model.js'

import type { LearningContentReadError } from './errors.js'

export class ContentUploadReader extends Context.Service<
  ContentUploadReader,
  {
    readonly find: (
      assetId: ContentAssetId,
    ) => Effect.Effect<Option.Option<ContentUpload>, LearningContentReadError>
    readonly findStale: (
      id: ContentAssetId,
      cutoff: DateTime.Utc,
    ) => Effect.Effect<Option.Option<StaleContentUpload>, LearningContentReadError>
    readonly createdBefore: (
      cutoff: DateTime.Utc,
      limit: number,
    ) => Effect.Effect<ReadonlyArray<StaleContentUpload>, LearningContentReadError>
  }
>()('api/modules/learning-content/ContentUploadReader') {}
