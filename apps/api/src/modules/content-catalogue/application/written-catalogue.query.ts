import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { Effect } from 'effect'

import { readContent, requireCatalogueQuestion } from './catalogue-read.service.js'
import type { CataloguePageRequest } from './catalogue.reader.js'
import { WrittenCatalogueReader, type WrittenCatalogueFilter } from './written-catalogue.reader.js'

export const listWrittenQuestions = Effect.fn('ContentCatalogue.listWrittenQuestions')(
  (userId: UserId, filter: WrittenCatalogueFilter) =>
    readContent(
      userId,
      WrittenCatalogueReader.use(reader => reader.questions(filter)),
    ),
)

export const getWrittenQuestion = Effect.fn('ContentCatalogue.getWrittenQuestion')(
  (userId: UserId, questionId: WrittenQuestionId) =>
    readContent(
      userId,
      WrittenCatalogueReader.use(reader => reader.question(questionId)).pipe(
        Effect.flatMap(requireCatalogueQuestion),
      ),
    ),
)

export const listWrittenRevisions = Effect.fn('ContentCatalogue.listWrittenRevisions')(
  (userId: UserId, questionId: WrittenQuestionId, page: CataloguePageRequest) =>
    readContent(
      userId,
      WrittenCatalogueReader.use(reader => reader.revisions(questionId, page)),
    ),
)

export const getWrittenRevision = Effect.fn('ContentCatalogue.getWrittenRevision')(
  (userId: UserId, questionId: WrittenQuestionId, revisionId: QuestionRevisionId) =>
    readContent(
      userId,
      WrittenCatalogueReader.use(reader => reader.revision(questionId, revisionId)).pipe(
        Effect.flatMap(requireCatalogueQuestion),
      ),
    ),
)

export const listWrittenPathChanges = Effect.fn('ContentCatalogue.listWrittenPathChanges')(
  (userId: UserId, questionId: WrittenQuestionId, page: CataloguePageRequest) =>
    readContent(
      userId,
      WrittenCatalogueReader.use(reader => reader.pathChanges(questionId, page)),
    ),
)

export const listWrittenWorkItems = Effect.fn('ContentCatalogue.listWrittenWorkItems')(
  (userId: UserId, questionId: WrittenQuestionId, page: CataloguePageRequest) =>
    readContent(
      userId,
      WrittenCatalogueReader.use(reader => reader.workItems(questionId, page)),
    ),
)
