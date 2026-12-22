import type { Uuid } from '@inzpro/domain/common/id'
import type { QuestionContentRevisionKind } from '@inzpro/domain/modules/learning-content/question-content-revision'

import type { CataloguePageRequest } from '../application/catalogue.reader.js'
import { toContentCatalogueReadError } from '../application/errors.js'
import type { ContentPath } from '../domain/catalogue.model.js'
import type { makeCatalogueStatements, PathRow } from './catalogue.statements.postgres.js'

export const toContentPath = (row: typeof PathRow.Type): ContentPath => ({
  id: row.id,
  name: row.name,
  specialization: {
    code: row.specializationCode,
    name: row.specializationName,
    description: row.specializationDescription,
  },
  kind: { code: row.kindCode, name: row.kindName },
  scope: { code: row.scopeCode, name: row.scopeName },
})

export const pageLinkedWorkItems = (
  statements: ReturnType<typeof makeCatalogueStatements>,
  kind: QuestionContentRevisionKind,
  questionId: Uuid,
  page: CataloguePageRequest,
) => statements.paginateWorkItems({ kind, questionId }, page).pipe(toContentCatalogueReadError)
