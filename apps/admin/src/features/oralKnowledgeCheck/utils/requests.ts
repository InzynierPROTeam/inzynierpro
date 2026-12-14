import { defaultPageLimit, PageLimit, PageNumber } from '@inzpro/domain/common/pagination'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'

import type { KnowledgeChecksSearch } from '../validation'

const checksPageSize = PageLimit.make(10)

export const knowledgeCheckCatalogueRequest = ({ pageSize, ...search }: KnowledgeChecksSearch) => ({
  query: {
    ...search,
    page: search.page ?? PageNumber.make(1),
    limit: PageLimit.make(pageSize ?? defaultPageLimit),
  },
})

export const knowledgeChecksRequest = (
  questionId: OralQuestionId,
  { checksPage = PageNumber.make(1) }: { checksPage?: PageNumber | undefined },
) => ({
  params: { questionId },
  query: { page: checksPage, limit: checksPageSize },
})
