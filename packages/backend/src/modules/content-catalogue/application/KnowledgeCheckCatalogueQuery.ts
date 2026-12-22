import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { Effect } from 'effect'

import type { CataloguePageRequest } from './CatalogueReader.js'
import { readContent } from './CatalogueReadQuery.js'
import {
  type KnowledgeCheckCatalogueFilter,
  KnowledgeCheckCatalogueReader,
} from './KnowledgeCheckCatalogueReader.js'

export const listKnowledgeChecks = Effect.fn('ContentCatalogue.listKnowledgeChecks')(
  (userId: UserId, filter: KnowledgeCheckCatalogueFilter) =>
    readContent(
      userId,
      KnowledgeCheckCatalogueReader.use(reader => reader.checks(filter)),
    ),
)

export const listOralKnowledgeChecks = Effect.fn('ContentCatalogue.listOralKnowledgeChecks')(
  (userId: UserId, questionId: OralQuestionId, page: CataloguePageRequest) =>
    readContent(
      userId,
      KnowledgeCheckCatalogueReader.use(reader => reader.questionChecks(questionId, page)),
    ),
)
