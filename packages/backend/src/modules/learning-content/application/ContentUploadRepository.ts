import type { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import { Context, type Effect } from 'effect'
import type { ContentUpload } from '~backend/modules/learning-content/domain/ContentUploadModel.js'

import type { LearningContentWriteError } from './Errors.js'

export class ContentUploadRepository extends Context.Service<
  ContentUploadRepository,
  {
    readonly trackStorageWrite: (
      upload: ContentUpload,
    ) => Effect.Effect<void, LearningContentWriteError>
    readonly create: (upload: ContentUpload) => Effect.Effect<void, LearningContentWriteError>
    readonly lock: (assetId: ContentAssetId) => Effect.Effect<void, LearningContentWriteError>
    readonly remove: (assetId: ContentAssetId) => Effect.Effect<void, LearningContentWriteError>
  }
>()('api/modules/learning-content/ContentUploadRepository') {}
