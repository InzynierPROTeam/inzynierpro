import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { Effect } from 'effect'

import { readContent } from './catalogue-read.service.js'
import type { CataloguePageRequest } from './catalogue.reader.js'
import {
  type KnowledgeCheckCatalogueFilter,
  KnowledgeCheckCatalogueReader,
} from './knowledge-check-catalogue.reader.js'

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
