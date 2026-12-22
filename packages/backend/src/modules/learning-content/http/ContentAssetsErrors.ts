import {
  ContentUploadNotFound,
  ContentUploadRejected,
} from '@inzpro/api-contracts/modules/learning-content/errors'
import type { ContentUploadRejection } from '@inzpro/domain/modules/learning-content/content-asset'
import { Effect } from 'effect'

export const contentUploadNotFound = Effect.fail(new ContentUploadNotFound())

export const contentUploadRejected = (reason: ContentUploadRejection) =>
  Effect.fail(new ContentUploadRejected({ reason }))
