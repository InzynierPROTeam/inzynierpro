import type { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import { imageAssetIds, type AnyRichContent } from '@inzpro/rich-content/rich-content'
import { Context, Layer, Array as Arr, Effect } from 'effect'
import { redactFailure } from '~backend/runtime/observability/RedactedFailure.js'

import { ContentAssetReader } from './ContentAssetReader.js'
import { FileStorage, signedReadLifetime } from './FileStorageService.js'

export type ContentAssetAddresses = ReadonlyMap<ContentAssetId, string>

export class ContentAssetService extends Context.Service<
  ContentAssetService,
  {
    readonly sign: (contents: ReadonlyArray<AnyRichContent>) => Effect.Effect<ContentAssetAddresses>
  }
>()('api/modules/learning-content/ContentAssetService') {
  static readonly layer = Layer.effect(
    ContentAssetService,
    Effect.gen(function* () {
      const contentAssetReader = yield* ContentAssetReader
      const fileStorage = yield* FileStorage

      const sign = Effect.fn('ContentAssetService.sign')(
        function* (contents: ReadonlyArray<AnyRichContent>) {
          const locations = yield* contentAssetReader.locations(
            Arr.dedupe(contents.flatMap(imageAssetIds)),
          )

          const addresses = yield* Effect.forEach(locations, location =>
            Effect.map(
              fileStorage.signedGetUrl(location.storageKey, signedReadLifetime),
              url => [location.id, url] as const,
            ),
          )

          return new Map<ContentAssetId, string>(addresses)
        },
        Effect.catch(error =>
          Effect.logWarning(
            'Content asset addresses are unavailable',
            redactFailure(error.cause),
          ).pipe(Effect.as(new Map<ContentAssetId, string>())),
        ),
      )

      return ContentAssetService.of({ sign })
    }),
  )
}
