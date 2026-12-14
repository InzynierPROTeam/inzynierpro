import { defaultPageLimit, PageLimit, PageNumber } from '@inzpro/domain/common/pagination'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'

import type { OralQuestionSearch, OralQuestionsSearch } from '../validation'

const relatedPageSize = PageLimit.make(10)

export const oralQuestionsRequest = ({ pageSize, ...search }: OralQuestionsSearch) => ({
  query: {
    ...search,
    page: search.page ?? PageNumber.make(1),
    limit: PageLimit.make(pageSize ?? defaultPageLimit),
  },
})

const historyRequest = (questionId: OralQuestionId, page = PageNumber.make(1)) => ({
  params: { questionId },
  query: { page, limit: relatedPageSize },
})

export const revisionsRequest = (
  questionId: OralQuestionId,
  { revisionsPage }: OralQuestionSearch,
) => historyRequest(questionId, revisionsPage)

export const structureChangesRequest = (
  questionId: OralQuestionId,
  { structurePage }: OralQuestionSearch,
) => historyRequest(questionId, structurePage)

export const regionalLinksRequest = (
  questionId: OralQuestionId,
  { regionalPage }: OralQuestionSearch,
) => historyRequest(questionId, regionalPage)

export const workItemsRequest = (
  questionId: OralQuestionId,
  { workItemsPage }: OralQuestionSearch,
) => historyRequest(questionId, workItemsPage)
