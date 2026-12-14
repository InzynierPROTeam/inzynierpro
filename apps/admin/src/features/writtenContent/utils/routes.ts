import { getRouteApi } from '@tanstack/react-router'

export const questionsRouteApi = getRouteApi('/_authenticated/_staff/content/written-questions/')

export const questionRouteApi = getRouteApi(
  '/_authenticated/_staff/content/written-questions/$questionId',
)

export const newWrittenQuestionRoute = getRouteApi(
  '/_authenticated/_staff/content/written-questions/add',
)
