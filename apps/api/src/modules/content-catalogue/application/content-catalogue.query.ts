import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { Effect, Option } from 'effect'
import { requirePermission } from '~api/modules/staff/application/staff-access.policy.js'

import { UnknownCatalogueQuestion } from '../domain/errors.js'
import {
  type CatalogueFilter,
  type CataloguePageRequest,
  ContentCatalogueReader,
  type DocumentFilter,
  type PathFilter,
} from './content-catalogue.reader.js'

const readAsEditor = <A, E, R>(
  userId: UserId,
  read: (reader: typeof ContentCatalogueReader.Service) => Effect.Effect<A, E, R>,
) =>
  Effect.gen(function* () {
    yield* requirePermission(userId, contentEditPermission)

    return yield* read(yield* ContentCatalogueReader)
  })

const requireFound = <A>(found: Option.Option<A>) =>
  Effect.fromOption(found).pipe(Effect.mapError(() => new UnknownCatalogueQuestion()))

export const listWrittenQuestions = Effect.fn('ContentCatalogue.listWrittenQuestions')(
  (userId: UserId, filter: CatalogueFilter) =>
    readAsEditor(userId, reader => reader.questions(filter)),
)

export const getWrittenQuestion = Effect.fn('ContentCatalogue.getWrittenQuestion')(
  (userId: UserId, questionId: WrittenQuestionId) =>
    readAsEditor(userId, reader => Effect.flatMap(reader.question(questionId), requireFound)),
)

export const listWrittenRevisions = Effect.fn('ContentCatalogue.listWrittenRevisions')(
  (userId: UserId, questionId: WrittenQuestionId, page: CataloguePageRequest) =>
    readAsEditor(userId, reader => reader.revisions(questionId, page)),
)

export const getWrittenRevision = Effect.fn('ContentCatalogue.getWrittenRevision')(
  (userId: UserId, questionId: WrittenQuestionId, revisionId: QuestionRevisionId) =>
    readAsEditor(userId, reader =>
      Effect.flatMap(reader.revision(questionId, revisionId), requireFound),
    ),
)

export const listQuestionPathChanges = Effect.fn('ContentCatalogue.listQuestionPathChanges')(
  (userId: UserId, questionId: WrittenQuestionId, page: CataloguePageRequest) =>
    readAsEditor(userId, reader => reader.pathChanges(questionId, page)),
)

export const listQuestionWorkItems = Effect.fn('ContentCatalogue.listQuestionWorkItems')(
  (userId: UserId, questionId: WrittenQuestionId, page: CataloguePageRequest) =>
    readAsEditor(userId, reader => reader.workItems(questionId, page)),
)

export const listContentDocuments = Effect.fn('ContentCatalogue.listContentDocuments')(
  (userId: UserId, filter: DocumentFilter) =>
    readAsEditor(userId, reader => reader.documents(filter)),
)

export const listContentPaths = Effect.fn('ContentCatalogue.listContentPaths')(
  (userId: UserId, filter: PathFilter) => readAsEditor(userId, reader => reader.paths(filter)),
)
