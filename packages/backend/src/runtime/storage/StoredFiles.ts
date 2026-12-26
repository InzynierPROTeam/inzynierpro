import type { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import { Context, type DateTime, Effect, Layer, Option } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  ContentAsset,
  ContentAssetLocation,
  ImageAsset,
  PdfAsset,
  PendingFile,
} from './StoredFileModel.js'
import { storedFilesStatements } from './StoredFilesStatements.js'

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
>()('backend/runtime/storage/StoredFiles') {
  static readonly layer = Layer.effect(
    StoredFiles,
    Effect.gen(function* () {
      const statements = yield* storedFilesStatements
      const wrap = InfrastructureError.wrap('StoredFiles')

      return StoredFiles.of({
        locations: Effect.fn('Storage.StoredFiles.locations')(function* (ids) {
          return ids.length === 0 ? [] : yield* statements.findLocations(ids)
        }, wrap),
        imageLocations: Effect.fn('Storage.StoredFiles.imageLocations')(function* (ids) {
          return ids.length === 0 ? [] : yield* statements.findImageLocations(ids)
        }, wrap),
        image: Effect.fn('Storage.StoredFiles.image')(function* (id) {
          const file = yield* statements.image(id).pipe(Effect.catchNoSuchElement)

          return Option.map(file, ({ sizeBytes, ...row }) => ({ ...row, size: sizeBytes }))
        }, wrap),
        pdf: Effect.fn('Storage.StoredFiles.pdf')(function* (id) {
          const file = yield* statements.pdf(id).pipe(Effect.catchNoSuchElement)

          return Option.map(file, ({ sizeBytes, ...row }) => ({ ...row, size: sizeBytes }))
        }, wrap),
        add: Effect.fn('Storage.StoredFiles.add')(function* (asset) {
          yield* statements.add({
            id: asset.id,
            storageKey: asset.storageKey,
            mediaType: asset.mediaType,
            width: 'width' in asset ? Option.some(asset.width) : Option.none(),
            height: 'height' in asset ? Option.some(asset.height) : Option.none(),
            sizeBytes: asset.size,
            pageCount: 'pageCount' in asset ? Option.some(asset.pageCount) : Option.none(),
          })
        }, wrap),
        addPending: Effect.fn('Storage.StoredFiles.addPending')(function* (file) {
          yield* statements.addPending(file)
        }, wrap),
        findPending: Effect.fn('Storage.StoredFiles.findPending')(function* (storageKey) {
          return yield* statements.findPending(storageKey)
        }, wrap),
        pendingUntil: Effect.fn('Storage.StoredFiles.pendingUntil')(function* (page) {
          return yield* statements.findPendingUntil(page)
        }, wrap),
        claimPending: Effect.fn('Storage.StoredFiles.claimPending')(function* (storageKey, after) {
          return Option.isSome(yield* statements.claimPending({ storageKey, after }))
        }, wrap),
        removePending: Effect.fn('Storage.StoredFiles.removePending')(function* (storageKey) {
          yield* statements.removePending(storageKey)
        }, wrap),
      })
    }),
  )
}
