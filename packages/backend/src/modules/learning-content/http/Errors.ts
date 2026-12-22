import {
  EliBuildNotFound,
  SourceConflict,
} from '@inzpro/api-contracts/modules/learning-content/errors'
import {
  DocumentDownloadNotAllowed,
  ReferenceDocumentNotFound,
} from '@inzpro/api-contracts/modules/learning-content/errors'
import { Effect } from 'effect'
import { logAndFailInternalServerError } from '~backend/runtime/http/InternalServerError.js'

export const referenceDocumentNotFound = Effect.fail(
  new ReferenceDocumentNotFound({
    type: 'reference_document_not_found',
    message: 'The selected reference document was not found.',
  }),
)

export const documentDownloadNotAllowed = Effect.fail(
  new DocumentDownloadNotAllowed({
    type: 'document_download_not_allowed',
    message: 'Downloading this document is not allowed.',
  }),
)

export const failLearningContentRead = logAndFailInternalServerError(
  'Could not read reference documents.',
)

export const failDocumentPdfSigning = logAndFailInternalServerError(
  'Could not sign the document PDF address.',
)

export const sourceConflict = Effect.fail(
  new SourceConflict({
    type: 'source_conflict',
    message: 'The source conflicts with the current catalogue.',
  }),
)

export const failSourceWrite = logAndFailInternalServerError('Could not save the source.')

export const eliBuildNotFound = Effect.fail(
  new EliBuildNotFound({
    type: 'eli_build_not_found',
    message: 'The requested ELI build was not found.',
  }),
)
