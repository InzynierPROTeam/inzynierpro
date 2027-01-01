import type { Uuid } from '@inzpro/domain/common/id'
import { PageLimit, PageNumber } from '@inzpro/domain/common/pagination'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import {
  WrittenQuestionId,
  QuestionRevisionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import {
  getOralQuestionQueryOptions,
  getOralRevisionQueryOptions,
} from '@inzpro/queries/modules/oral-content/queries'
import {
  getWrittenQuestionQueryOptions,
  getWrittenRevisionQueryOptions,
} from '@inzpro/queries/modules/written-content/queries'
import { getRouteApi } from '@tanstack/react-router'
import { apiHttpClient } from '~admin/lib/api-client'

export const publicationRoute = getRouteApi('/_authenticated/_staff/publication-batches')
export const sampleSize = 5
const groupsPerPage = PageLimit.make(3)

export const batchRequest = (page = PageNumber.make(1)) => ({
  query: { page, limit: groupsPerPage },
})

export const writtenQuestionOptions = (userId: UserId, questionId: Uuid) =>
  getWrittenQuestionQueryOptions(apiHttpClient, userId, {
    params: { questionId: WrittenQuestionId.make(questionId) },
  })

export const oralQuestionOptions = (userId: UserId, questionId: Uuid) =>
  getOralQuestionQueryOptions(apiHttpClient, userId, {
    params: { questionId: OralQuestionId.make(questionId) },
  })

export const writtenOptions = (userId: UserId, questionId: Uuid, revisionId: Uuid) =>
  getWrittenRevisionQueryOptions(apiHttpClient, userId, {
    params: {
      questionId: WrittenQuestionId.make(questionId),
      revisionId: QuestionRevisionId.make(revisionId),
    },
  })

export const oralOptions = (userId: UserId, questionId: Uuid, revisionId: Uuid) =>
  getOralRevisionQueryOptions(apiHttpClient, userId, {
    params: {
      questionId: OralQuestionId.make(questionId),
      revisionId: OralRevisionId.make(revisionId),
    },
  })
