import type {
  ByteSize,
  ContentAssetMediaType,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { Context, Duration, type Effect, type Option } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export type ObjectContent = {
  readonly key: string
  readonly mediaType: ContentAssetMediaType
  readonly body: Uint8Array
}

export type UploadedFile = {
  readonly key: string
  readonly mediaType: ContentAssetMediaType
  readonly size: ByteSize
}

export class FileStorage extends Context.Service<
  FileStorage,
  {
    readonly put: (object: ObjectContent) => Effect.Effect<void, InfrastructureError>
    readonly storedSize: (
      key: string,
    ) => Effect.Effect<Option.Option<ByteSize>, InfrastructureError>
    readonly read: (key: string) => Effect.Effect<Uint8Array, InfrastructureError>
    readonly remove: (key: string) => Effect.Effect<void, InfrastructureError>
    readonly signedPutUrl: (
      file: UploadedFile,
      lifetime: Duration.Duration,
    ) => Effect.Effect<string, InfrastructureError>
    readonly signedGetUrl: (
      key: string,
      lifetime: Duration.Duration,
    ) => Effect.Effect<string, InfrastructureError>
    readonly signedDownloadUrl: (
      key: string,
      lifetime: Duration.Duration,
      fileName: string,
    ) => Effect.Effect<string, InfrastructureError>
  }
>()('backend/runtime/storage/FileStorage') {}

export const signedReadLifetime = Duration.hours(1)
