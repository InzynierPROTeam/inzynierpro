import { Effect, Layer, Option } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { StoredFiles } from './StoredFiles.js'
import { storedFilesStatements } from './StoredFilesStatements.js'

export const layer = Layer.effect(
  StoredFiles,
  Effect.gen(function* () {
    const statements = yield* storedFilesStatements
    const wrap = InfrastructureError.wrap('StoredFiles')

    return StoredFiles.of({
      locations: Effect.fn('Storage.SqlStoredFiles.locations')(function* (ids) {
        return ids.length === 0 ? [] : yield* statements.findLocations(ids)
      }, wrap),
      imageLocations: Effect.fn('Storage.SqlStoredFiles.imageLocations')(function* (ids) {
        return ids.length === 0 ? [] : yield* statements.findImageLocations(ids)
      }, wrap),
      image: Effect.fn('Storage.SqlStoredFiles.image')(function* (id) {
        const file = yield* statements.image(id).pipe(Effect.catchNoSuchElement)

        return Option.map(file, ({ sizeBytes, ...row }) => ({ ...row, size: sizeBytes }))
      }, wrap),
      pdf: Effect.fn('Storage.SqlStoredFiles.pdf')(function* (id) {
        const file = yield* statements.pdf(id).pipe(Effect.catchNoSuchElement)

        return Option.map(file, ({ sizeBytes, ...row }) => ({ ...row, size: sizeBytes }))
      }, wrap),
      add: Effect.fn('Storage.SqlStoredFiles.add')(function* (asset) {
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
      addPending: Effect.fn('Storage.SqlStoredFiles.addPending')(function* (file) {
        yield* statements.addPending(file)
      }, wrap),
      findPending: Effect.fn('Storage.SqlStoredFiles.findPending')(function* (storageKey) {
        return yield* statements.findPending(storageKey)
      }, wrap),
      pendingUntil: Effect.fn('Storage.SqlStoredFiles.pendingUntil')(function* (page) {
        return yield* statements.findPendingUntil(page)
      }, wrap),
      claimPending: Effect.fn('Storage.SqlStoredFiles.claimPending')(function* (storageKey, after) {
        return Option.isSome(yield* statements.claimPending({ storageKey, after }))
      }, wrap),
      removePending: Effect.fn('Storage.SqlStoredFiles.removePending')(function* (storageKey) {
        yield* statements.removePending(storageKey)
      }, wrap),
    })
  }),
)
