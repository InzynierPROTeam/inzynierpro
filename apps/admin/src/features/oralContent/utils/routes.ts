import { getRouteApi } from '@tanstack/react-router'

export const oralQuestionsRoute = getRouteApi('/_authenticated/_staff/content/oral-questions/')

export const oralQuestionRoute = getRouteApi(
  '/_authenticated/_staff/content/oral-questions/$questionId',
)

export const newOralQuestionRoute = getRouteApi('/_authenticated/_staff/content/oral-questions/add')
