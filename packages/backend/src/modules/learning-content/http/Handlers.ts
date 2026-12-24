import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { PathAccessDenied } from '@inzpro/api-contracts/modules/preparation/errors'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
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
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'
import {
  withContentAssetAddresses,
  withPageContentAssetAddresses,
} from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

import { documentDownloadNotAllowed, referenceDocumentNotFound } from './Errors.js'
import {
  toDocumentPackageCandidateDto,
  toLinkedOralQuestionDto,
  toReferenceDocumentDto,
} from './Mappers.js'
import { toDocumentSectionDtos } from './SharedResponseMapper.js'

const signedDocumentSectionDtos = withContentAssetAddresses(
  (sections: ReadonlyArray<DocumentSection>) =>
    sections.flatMap(section => Option.toArray(section.content)),
  toDocumentSectionDtos,
)

export const layer = HttpApiBuilder.group(ServerApi, 'Sources', handlers =>
  handlers
    .handle('GetReferenceDocuments', ({ params, query }) =>
      Effect.flatMap(CurrentUser, user =>
        getReferenceDocuments(user.id, params.qualificationPathId, query),
      ).pipe(
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
          InvalidCursor: () => invalidCursor,
        }),
      ),
    )
    .handle('GetReferenceDocument', ({ params, query }) =>
      Effect.flatMap(CurrentUser, user =>
        getReferenceDocument(
          user.id,
          params.qualificationPathId,
          params.code,
          Option.fromUndefinedOr(query.editionId),
        ),
      ).pipe(
        Effect.map(document => ({ document: toReferenceDocumentDto(document) })),
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
          UnknownReferenceDocument: () => referenceDocumentNotFound,
        }),
      ),
    )
    .handle('GetDocumentSections', ({ params, query }) =>
      Effect.flatMap(CurrentUser, user =>
        getDocumentSections(
          user.id,
          params.qualificationPathId,
          params.code,
          Option.fromUndefinedOr(query.editionId),
        ),
      ).pipe(
        Effect.flatMap(signedDocumentSectionDtos),
        Effect.map(sections => ({ sections })),
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          ReferenceDocumentTextUnavailable: () => referenceDocumentNotFound,
        }),
      ),
    )
    .handle('GetDocumentPdf', ({ params, query }) =>
      Effect.flatMap(CurrentUser, user =>
        getDocumentPdfUrl(
          user.id,
          params.qualificationPathId,
          params.code,
          Option.fromUndefinedOr(query.editionId),
        ),
      ).pipe(
        Effect.map(url => ({ url })),
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          ReferenceDocumentPdfUnavailable: () => referenceDocumentNotFound,
        }),
      ),
    )
    .handle('GetDocumentPdfDownload', ({ params, query }) =>
      Effect.flatMap(CurrentUser, user =>
        getDocumentPdfDownloads(
          user.id,
          params.qualificationPathId,
          params.code,
          Option.fromUndefinedOr(query.editionId),
        ),
      ).pipe(
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          ReferenceDocumentPdfUnavailable: () => referenceDocumentNotFound,
          DocumentDownloadNotAllowed: () => documentDownloadNotAllowed,
        }),
      ),
    )
    .handle('GetDocumentPackageCandidates', ({ params }) =>
      Effect.flatMap(CurrentUser, user =>
        getDocumentPackageCandidates(user.id, params.qualificationPathId),
      ).pipe(
        Effect.map(documents => ({ documents: documents.map(toDocumentPackageCandidateDto) })),
        Effect.catchTags({ PathPermissionDenied: () => Effect.fail(new PathAccessDenied()) }),
      ),
    )
    .handle('GetDocumentQuestionCounts', ({ params, query }) =>
      Effect.flatMap(CurrentUser, user =>
        getDocumentQuestionCounts(
          user.id,
          params.qualificationPathId,
          params.code,
          Option.fromUndefinedOr(query.editionId),
        ),
      ).pipe(
        Effect.map(units => ({ units })),
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          ReferenceDocumentTextUnavailable: () => referenceDocumentNotFound,
        }),
      ),
    )
    .handle('GetLinkedWrittenQuestions', ({ params, query: { address, editionId, ...page } }) =>
      Effect.flatMap(CurrentUser, user =>
        getLinkedWrittenQuestions(
          user.id,
          params.qualificationPathId,
          params.code,
          address,
          page,
          Option.fromUndefinedOr(editionId),
        ),
      ).pipe(
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
          InvalidCursor: () => invalidCursor,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          ReferenceDocumentTextUnavailable: () => referenceDocumentNotFound,
        }),
      ),
    )
    .handle('GetLinkedOralQuestions', ({ params, query: { address, editionId, ...page } }) =>
      Effect.flatMap(CurrentUser, user =>
        getLinkedOralQuestions(
          user.id,
          params.qualificationPathId,
          params.code,
          address,
          page,
          Option.fromUndefinedOr(editionId),
        ),
      ).pipe(
        Effect.flatMap(
          withPageContentAssetAddresses(question => [question.body], toLinkedOralQuestionDto),
        ),
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
          InvalidCursor: () => invalidCursor,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          ReferenceDocumentTextUnavailable: () => referenceDocumentNotFound,
        }),
      ),
    ),
)
