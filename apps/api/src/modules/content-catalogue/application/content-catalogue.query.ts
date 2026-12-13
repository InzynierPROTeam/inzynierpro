import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { Effect, Option } from 'effect'
import { documentPdfAddressLifetime } from '~api/modules/learning-content/application/document-pdf.query.js'
import { FileStorage } from '~api/modules/learning-content/application/file-storage.service.js'
import { requireContentAccess } from '~api/modules/staff/application/staff-access.policy.js'

import { UnknownCatalogueQuestion, UnknownDocumentMaterial } from '../domain/errors.js'
import {
  type CatalogueFilter,
  type CataloguePageRequest,
  ContentCatalogueReader,
  type DocumentFilter,
  type PathFilter,
} from './content-catalogue.reader.js'

const readContent = <A, E, R>(
  userId: UserId,
  read: (reader: typeof ContentCatalogueReader.Service) => Effect.Effect<A, E, R>,
) =>
  Effect.gen(function* () {
    yield* requireContentAccess(userId)

    return yield* read(yield* ContentCatalogueReader)
  })

const requireFound = <A>(found: Option.Option<A>) =>
  Effect.fromOption(found).pipe(Effect.mapError(() => new UnknownCatalogueQuestion()))

export const listWrittenQuestions = Effect.fn('ContentCatalogue.listWrittenQuestions')(
  (userId: UserId, filter: CatalogueFilter) =>
    readContent(userId, reader => reader.questions(filter)),
)

export const getWrittenQuestion = Effect.fn('ContentCatalogue.getWrittenQuestion')(
  (userId: UserId, questionId: WrittenQuestionId) =>
    readContent(userId, reader => Effect.flatMap(reader.question(questionId), requireFound)),
)

export const listWrittenRevisions = Effect.fn('ContentCatalogue.listWrittenRevisions')(
  (userId: UserId, questionId: WrittenQuestionId, page: CataloguePageRequest) =>
    readContent(userId, reader => reader.revisions(questionId, page)),
)

export const getWrittenRevision = Effect.fn('ContentCatalogue.getWrittenRevision')(
  (userId: UserId, questionId: WrittenQuestionId, revisionId: QuestionRevisionId) =>
    readContent(userId, reader =>
      Effect.flatMap(reader.revision(questionId, revisionId), requireFound),
    ),
)

export const listQuestionPathChanges = Effect.fn('ContentCatalogue.listQuestionPathChanges')(
  (userId: UserId, questionId: WrittenQuestionId, page: CataloguePageRequest) =>
    readContent(userId, reader => reader.pathChanges(questionId, page)),
)

export const listQuestionWorkItems = Effect.fn('ContentCatalogue.listQuestionWorkItems')(
  (userId: UserId, questionId: WrittenQuestionId, page: CataloguePageRequest) =>
    readContent(userId, reader => reader.workItems(questionId, page)),
)

export const listContentDocuments = Effect.fn('ContentCatalogue.listContentDocuments')(
  (userId: UserId, filter: DocumentFilter) =>
    readContent(userId, reader => reader.documents(filter)),
)

const requireMaterial = <A>(found: Option.Option<A>) =>
  Effect.fromOption(found).pipe(Effect.mapError(() => new UnknownDocumentMaterial()))

export const getDocumentFragment = Effect.fn('ContentCatalogue.getDocumentFragment')(
  (userId: UserId, documentId: ReferenceDocumentId, address: DocumentSectionAddress) =>
    readContent(userId, reader =>
      Effect.flatMap(reader.documentFragment(documentId, address), requireMaterial),
    ),
)

export const getDocumentSections = Effect.fn('ContentCatalogue.getDocumentSections')(
  (userId: UserId, documentId: ReferenceDocumentId) =>
    readContent(userId, reader =>
      Effect.flatMap(reader.documentSections(documentId), requireMaterial),
    ),
)

export const getDocumentPdfAddress = Effect.fn('ContentCatalogue.getDocumentPdfAddress')(
  (userId: UserId, documentId: ReferenceDocumentId) =>
    readContent(userId, reader =>
      Effect.gen(function* () {
        const storageKey = yield* requireMaterial(yield* reader.documentPdfStorageKey(documentId))
        const fileStorage = yield* FileStorage

        return yield* fileStorage.signedGetUrl(storageKey, documentPdfAddressLifetime)
      }),
    ),
)

export const listContentPaths = Effect.fn('ContentCatalogue.listContentPaths')(
  (userId: UserId, filter: PathFilter) => readContent(userId, reader => reader.paths(filter)),
)
