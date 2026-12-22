import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import { accountReadLimit, limitByUser } from '~backend/runtime/http/RateLimit.js'
import {
  withContentAssetAddresses,
  withPageContentAssetAddresses,
} from '~backend/modules/learning-content/application/ContentAssetAddressesProjection.js'
import { getDocumentPackageCandidates } from '~backend/modules/learning-content/application/DocumentPackageQuery.js'
import {
  getDocumentPdfDownloads,
  getDocumentPdfUrl,
} from '~backend/modules/learning-content/application/DocumentPdfQuery.js'
import { getDocumentSections } from '~backend/modules/learning-content/application/DocumentSectionsQuery.js'
import {
  getDocumentQuestionCounts,
  getLinkedOralQuestions,
  getLinkedWrittenQuestions,
} from '~backend/modules/learning-content/application/LinkedQuestionsQuery.js'
import { getReferenceDocument } from '~backend/modules/learning-content/application/ReferenceDocumentQuery.js'
import { getReferenceDocuments } from '~backend/modules/learning-content/application/ReferenceDocumentsQuery.js'
import type { DocumentSection } from '~backend/modules/learning-content/domain/ReferenceDocumentModel.js'
import { failPreparationRead, pathAccessDenied } from '~backend/modules/preparation/http/Errors.js'

import {
  documentDownloadNotAllowed,
  failDocumentPdfSigning,
  failLearningContentRead,
  referenceDocumentNotFound,
} from './Errors.js'
import {
  toDocumentPackageCandidateDto,
  toDocumentSectionDtos,
  toLinkedOralQuestionDto,
  toReferenceDocumentDto,
} from './Mappers.js'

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
