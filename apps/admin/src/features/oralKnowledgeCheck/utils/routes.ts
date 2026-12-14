import { getRouteApi } from '@tanstack/react-router'

export const oralQuestionRoute = getRouteApi(
  '/_authenticated/_staff/content/oral-questions/$questionId',
)

export const newKnowledgeCheckRoute = getRouteApi(
  '/_authenticated/_staff/content/oral-questions/$questionId_/knowledge-checks/add',
)

export const knowledgeChecksRoute = getRouteApi('/_authenticated/_staff/content/knowledge-checks/')
