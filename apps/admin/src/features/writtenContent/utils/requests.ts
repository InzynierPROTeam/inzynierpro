import {
  defaultPageLimit,
  descendingSort,
  PageLimit,
  PageNumber,
} from '@inzpro/domain/common/pagination'
import { questionUpdatedAtColumn } from '@inzpro/domain/modules/learning-content/question-draft'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import type {
  WrittenQuestionSearch,
  WrittenQuestionsSearch,
} from '~admin/features/writtenContent/validation'

export const questionsRequest = ({
  page = PageNumber.make(1),
  pageSize = defaultPageLimit,
  sortBy = questionUpdatedAtColumn,
  sortDirection = descendingSort,
  search,
  documentId,
  pathId,
  state,
  openWorkItems,
}: WrittenQuestionsSearch) => ({
  query: {
    page,
    limit: PageLimit.make(pageSize),
    sortBy,
    sortDirection,
    search: search === '' ? undefined : search,
    documentId,
    pathId,
    state,
    openWorkItems,
  },
})

const questionPage = (questionId: WrittenQuestionId, page = PageNumber.make(1)) => ({
  params: { questionId },
  query: page === 1 ? {} : { page },
})

export const revisionsRequest = (
  questionId: WrittenQuestionId,
  { revisionsPage }: WrittenQuestionSearch,
) => questionPage(questionId, revisionsPage)

export const pathChangesRequest = (
  questionId: WrittenQuestionId,
  { pathChangesPage }: WrittenQuestionSearch,
) => questionPage(questionId, pathChangesPage)

export const workItemsRequest = (
  questionId: WrittenQuestionId,
  { workItemsPage }: WrittenQuestionSearch,
) => questionPage(questionId, workItemsPage)
