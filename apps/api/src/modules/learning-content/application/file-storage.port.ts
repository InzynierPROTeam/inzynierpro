import type {
  ByteSize,
  ContentAssetMediaType,
  ImageMediaType,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { Context, Duration, type Effect, type Option } from 'effect'

import type { FileStorageError } from './errors.js'

export type StoredFile = {
  readonly key: string
  readonly mediaType: ContentAssetMediaType
  readonly body: Uint8Array
}

export type UploadedFile = {
  readonly key: string
  readonly mediaType: ImageMediaType
  readonly size: ByteSize
}

export class FileStorage extends Context.Service<
  FileStorage,
  {
    readonly put: (file: StoredFile) => Effect.Effect<void, FileStorageError>
    readonly storedSize: (key: string) => Effect.Effect<Option.Option<ByteSize>, FileStorageError>
    readonly read: (key: string) => Effect.Effect<Uint8Array, FileStorageError>
    readonly remove: (key: string) => Effect.Effect<void, FileStorageError>
    readonly signedPutUrl: (
      file: UploadedFile,
      lifetime: Duration.Duration,
    ) => Effect.Effect<string, FileStorageError>
    readonly signedGetUrl: (
      key: string,
      lifetime: Duration.Duration,
    ) => Effect.Effect<string, FileStorageError>
    readonly signedDownloadUrl: (
      key: string,
      lifetime: Duration.Duration,
      fileName: string,
    ) => Effect.Effect<string, FileStorageError>
  }
>()('api/modules/learning-content/FileStorage') {}

export const signedReadLifetime = Duration.hours(1)
