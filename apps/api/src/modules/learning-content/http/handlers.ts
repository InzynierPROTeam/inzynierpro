import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { invalidCursor } from '~api/lib/invalid-cursor.js'
import { accountReadLimit, limitByUser } from '~api/lib/rate-limit.js'
import {
  withContentAssetAddresses,
  withPageContentAssetAddresses,
} from '~api/modules/learning-content/application/content-asset-addresses.projection.js'
import { getDocumentPackageCandidates } from '~api/modules/learning-content/application/document-package.query.js'
import {
  getDocumentPdfDownloads,
  getDocumentPdfUrl,
} from '~api/modules/learning-content/application/document-pdf.query.js'
import { getDocumentSections } from '~api/modules/learning-content/application/document-sections.query.js'
import {
  getDocumentQuestionCounts,
  getLinkedOralQuestions,
  getLinkedWrittenQuestions,
} from '~api/modules/learning-content/application/linked-questions.query.js'
import { getReferenceDocument } from '~api/modules/learning-content/application/reference-document.query.js'
import { getReferenceDocuments } from '~api/modules/learning-content/application/reference-documents.query.js'
import type { DocumentSection } from '~api/modules/learning-content/domain/reference-document.model.js'
import { failPreparationRead, pathAccessDenied } from '~api/modules/preparation/http/errors.js'

import {
  documentDownloadNotAllowed,
  failDocumentPdfSigning,
  failLearningContentRead,
  referenceDocumentNotFound,
} from './errors.js'
import {
  toDocumentPackageCandidateDto,
  toDocumentSectionDtos,
  toLinkedOralQuestionDto,
  toReferenceDocumentDto,
} from './mappers.js'

const signedDocumentSectionDtos = withContentAssetAddresses(
  (sections: ReadonlyArray<DocumentSection>) =>
    sections.flatMap(section => Option.toArray(section.content)),
  toDocumentSectionDtos,
)

export const layer = HttpApiBuilder.group(Api, 'Sources', handlers =>
  handlers
    .handle('GetReferenceDocuments', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            getReferenceDocuments(user.id, params.qualificationPathId, query),
          ),
        ),
        Effect.catchTags({
          PreparationReadError: failPreparationRead,
          PathPermissionDenied: () => pathAccessDenied,
          LearningContentReadError: failLearningContentRead,
          InvalidCursor: () => invalidCursor,
        }),
      ),
    )
    .handle('GetReferenceDocument', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            getReferenceDocument(
              user.id,
              params.qualificationPathId,
              params.code,
              Option.fromUndefinedOr(query.editionId),
            ),
          ),
        ),
        Effect.map(document => ({ document: toReferenceDocumentDto(document) })),
        Effect.catchTags({
          PreparationReadError: failPreparationRead,
          PathPermissionDenied: () => pathAccessDenied,
          LearningContentReadError: failLearningContentRead,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
        }),
      ),
    )
    .handle('GetDocumentSections', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            getDocumentSections(
              user.id,
              params.qualificationPathId,
              params.code,
              Option.fromUndefinedOr(query.editionId),
            ),
          ),
        ),
        Effect.flatMap(signedDocumentSectionDtos),
        Effect.map(sections => ({ sections })),
        Effect.catchTags({
          PreparationReadError: failPreparationRead,
          PathPermissionDenied: () => pathAccessDenied,
          LearningContentReadError: failLearningContentRead,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          ReferenceDocumentTextUnavailable: () => referenceDocumentNotFound,
        }),
      ),
    )
    .handle('GetDocumentPdf', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            getDocumentPdfUrl(
              user.id,
              params.qualificationPathId,
              params.code,
              Option.fromUndefinedOr(query.editionId),
            ),
          ),
        ),
        Effect.map(url => ({ url })),
        Effect.catchTags({
          PreparationReadError: failPreparationRead,
          PathPermissionDenied: () => pathAccessDenied,
          LearningContentReadError: failLearningContentRead,
          FileStorageError: failDocumentPdfSigning,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          ReferenceDocumentPdfUnavailable: () => referenceDocumentNotFound,
        }),
      ),
    )
    .handle('GetDocumentPdfDownload', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            getDocumentPdfDownloads(
              user.id,
              params.qualificationPathId,
              params.code,
              Option.fromUndefinedOr(query.editionId),
            ),
          ),
        ),
        Effect.catchTags({
          PreparationReadError: failPreparationRead,
          PathPermissionDenied: () => pathAccessDenied,
          LearningContentReadError: failLearningContentRead,
          FileStorageError: failDocumentPdfSigning,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          ReferenceDocumentPdfUnavailable: () => referenceDocumentNotFound,
          DocumentDownloadNotAllowed: () => documentDownloadNotAllowed,
        }),
      ),
    )
    .handle('GetDocumentPackageCandidates', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            getDocumentPackageCandidates(user.id, params.qualificationPathId),
          ),
        ),
        Effect.map(documents => ({ documents: documents.map(toDocumentPackageCandidateDto) })),
        Effect.catchTags({
          PreparationReadError: failPreparationRead,
          PathPermissionDenied: () => pathAccessDenied,
          LearningContentReadError: failLearningContentRead,
        }),
      ),
    )
    .handle('GetDocumentQuestionCounts', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            getDocumentQuestionCounts(
              user.id,
              params.qualificationPathId,
              params.code,
              Option.fromUndefinedOr(query.editionId),
            ),
          ),
        ),
        Effect.map(units => ({ units })),
        Effect.catchTags({
          PreparationReadError: failPreparationRead,
          PathPermissionDenied: () => pathAccessDenied,
          LearningContentReadError: failLearningContentRead,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          ReferenceDocumentTextUnavailable: () => referenceDocumentNotFound,
        }),
      ),
    )
    .handle('GetLinkedWrittenQuestions', ({ params, query: { address, editionId, ...page } }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            getLinkedWrittenQuestions(
              user.id,
              params.qualificationPathId,
              params.code,
              address,
              page,
              Option.fromUndefinedOr(editionId),
            ),
          ),
        ),
        Effect.catchTags({
          PreparationReadError: failPreparationRead,
          PathPermissionDenied: () => pathAccessDenied,
          LearningContentReadError: failLearningContentRead,
          InvalidCursor: () => invalidCursor,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          ReferenceDocumentTextUnavailable: () => referenceDocumentNotFound,
        }),
      ),
    )
    .handle('GetLinkedOralQuestions', ({ params, query: { address, editionId, ...page } }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            getLinkedOralQuestions(
              user.id,
              params.qualificationPathId,
              params.code,
              address,
              page,
              Option.fromUndefinedOr(editionId),
            ),
          ),
        ),
        Effect.flatMap(
          withPageContentAssetAddresses(question => [question.body], toLinkedOralQuestionDto),
        ),
        Effect.catchTags({
          PreparationReadError: failPreparationRead,
          PathPermissionDenied: () => pathAccessDenied,
          LearningContentReadError: failLearningContentRead,
          InvalidCursor: () => invalidCursor,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          ReferenceDocumentTextUnavailable: () => referenceDocumentNotFound,
        }),
      ),
    ),
)
