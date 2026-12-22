import type { ContentUploadRejection } from '@inzpro/domain/modules/learning-content/content-asset'
import { Data } from 'effect'

export class ContentUploadMissing extends Data.TaggedError('ContentUploadMissing') {}

export class ContentUploadRejected extends Data.TaggedError('ContentUploadRejected')<{
  readonly reason: ContentUploadRejection
}> {}
