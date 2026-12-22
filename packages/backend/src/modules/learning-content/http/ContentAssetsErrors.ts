import {
  ContentUploadNotFound,
  ContentUploadRejected,
} from '@inzpro/api-contracts/modules/learning-content/errors'
import type { ContentUploadRejection } from '@inzpro/domain/modules/learning-content/content-asset'
import { Effect } from 'effect'
import { logAndFailInternalServerError } from '~backend/runtime/http/InternalServerError.js'

export const contentUploadNotFound = Effect.fail(
  new ContentUploadNotFound({
    type: 'content_upload_not_found',
    message: 'This upload does not exist or can no longer be confirmed.',
  }),
)

export const contentUploadRejected = (reason: ContentUploadRejection) =>
  Effect.fail(
    new ContentUploadRejected({
      type: 'content_upload_rejected',
      message: 'The uploaded file is not an accepted file.',
      reason,
    }),
  )

export const failContentUploadRead = logAndFailInternalServerError('Could not read the upload.')

export const failContentUploadWrite = logAndFailInternalServerError('Could not store the upload.')

export const failContentUploadStorage = logAndFailInternalServerError(
  'Could not reach the file storage.',
)
