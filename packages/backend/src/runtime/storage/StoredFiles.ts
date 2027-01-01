import type { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import { Context, type DateTime, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  ContentAsset,
  ContentAssetLocation,
  ImageAsset,
  PdfAsset,
  PendingFile,
} from './StoredFileModel.js'

type Locations = (
  ids: ReadonlyArray<ContentAssetId>,
) => Effect.Effect<ReadonlyArray<ContentAssetLocation>, InfrastructureError>

type Find<A> = (id: ContentAssetId) => Effect.Effect<Option.Option<A>, InfrastructureError>

export class StoredFiles extends Context.Service<
  StoredFiles,
  {
    readonly locations: Locations
    readonly imageLocations: Locations
    readonly image: Find<typeof ImageAsset.Type>
    readonly pdf: Find<typeof PdfAsset.Type>
    readonly add: (asset: ContentAsset) => Effect.Effect<void, InfrastructureError>
    readonly addPending: (file: PendingFile) => Effect.Effect<void, InfrastructureError>
    readonly findPending: (
      storageKey: string,
    ) => Effect.Effect<Option.Option<PendingFile>, InfrastructureError>
    readonly pendingUntil: (page: {
      readonly until: DateTime.Utc
      readonly after: Pick<PendingFile, 'createdAt' | 'storageKey'>
      readonly limit: number
    }) => Effect.Effect<ReadonlyArray<PendingFile>, InfrastructureError>
    readonly claimPending: (
      storageKey: string,
      after: DateTime.Utc,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly removePending: (storageKey: string) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/runtime/storage/StoredFiles') {}
