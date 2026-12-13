import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { Effect } from 'effect'

import { readContent, requireCatalogueQuestion } from './catalogue-read.service.js'
import type { CataloguePageRequest } from './catalogue.reader.js'
import {
  OralCatalogueReader,
  type OralCatalogueFilter,
  type OralCategoryFilter,
  type OralChamberFilter,
} from './oral-catalogue.reader.js'

export const listOralQuestions = Effect.fn('ContentCatalogue.listOralQuestions')(
  (userId: UserId, filter: OralCatalogueFilter) =>
    readContent(
      userId,
      OralCatalogueReader.use(reader => reader.questions(filter)),
    ),
)

export const getOralQuestion = Effect.fn('ContentCatalogue.getOralQuestion')(
  (userId: UserId, id: OralQuestionId) =>
    readContent(
      userId,
      OralCatalogueReader.use(reader => reader.question(id)).pipe(
        Effect.flatMap(requireCatalogueQuestion),
      ),
    ),
)

export const listOralRevisions = Effect.fn('ContentCatalogue.listOralRevisions')(
  (userId: UserId, id: OralQuestionId, page: CataloguePageRequest) =>
    readContent(
      userId,
      OralCatalogueReader.use(reader => reader.revisions(id, page)),
    ),
)

export const getOralRevision = Effect.fn('ContentCatalogue.getOralRevision')(
  (userId: UserId, id: OralQuestionId, revisionId: OralRevisionId) =>
    readContent(
      userId,
      OralCatalogueReader.use(reader => reader.revision(id, revisionId)).pipe(
        Effect.flatMap(requireCatalogueQuestion),
      ),
    ),
)

export const listOralStructureChanges = Effect.fn('ContentCatalogue.listOralStructureChanges')(
  (userId: UserId, id: OralQuestionId, page: CataloguePageRequest) =>
    readContent(
      userId,
      OralCatalogueReader.use(reader => reader.structureChanges(id, page)),
    ),
)

export const listOralWorkItems = Effect.fn('ContentCatalogue.listOralWorkItems')(
  (userId: UserId, id: OralQuestionId, page: CataloguePageRequest) =>
    readContent(
      userId,
      OralCatalogueReader.use(reader => reader.workItems(id, page)),
    ),
)

export const listOralRegionalLinks = Effect.fn('ContentCatalogue.listOralRegionalLinks')(
  (userId: UserId, id: OralQuestionId, page: CataloguePageRequest) =>
    readContent(
      userId,
      OralCatalogueReader.use(reader => reader.regionalLinks(id, page)),
    ),
)

export const listOralCategories = Effect.fn('ContentCatalogue.listOralCategories')(
  (userId: UserId, filter: OralCategoryFilter) =>
    readContent(
      userId,
      OralCatalogueReader.use(reader => reader.categories(filter)),
    ),
)

export const listOralChambers = Effect.fn('ContentCatalogue.listOralChambers')(
  (userId: UserId, filter: OralChamberFilter) =>
    readContent(
      userId,
      OralCatalogueReader.use(reader => reader.chambers(filter)),
    ),
)
