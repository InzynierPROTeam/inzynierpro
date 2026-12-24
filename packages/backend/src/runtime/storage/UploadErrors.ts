import type { ContentUploadRejection } from '@inzpro/domain/modules/learning-content/content-asset'
import { Data } from 'effect'

export class ContentUploadNotFound extends Data.TaggedError('ContentUploadNotFound') {}

export class ContentUploadRejected extends Data.TaggedError('ContentUploadRejected')<{
  readonly reason: ContentUploadRejection
}> {}
