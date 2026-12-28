import {
  type ListKnowledgeChecksRequest,
  type ListOralKnowledgeChecksRequest,
  type ListKnowledgeCheckRevisionsRequest,
} from '@inzpro/api-client/modules/knowledge-check-content'
import { type UserId } from '@inzpro/domain/modules/identity/user'
import { type OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'

export const knowledgeCheckContentKeys = {
  all: ['knowledge-check-content'] as const,
  account: (userId: UserId) => [...knowledgeCheckContentKeys.all, 'account', userId] as const,
  lists: (userId: UserId) => [...knowledgeCheckContentKeys.account(userId), 'lists'] as const,
  question: (userId: UserId, questionId: OralQuestionId) =>
    [...knowledgeCheckContentKeys.account(userId), 'question', questionId] as const,
  listKnowledgeChecks: (userId: UserId, req: ListKnowledgeChecksRequest) =>
    [...knowledgeCheckContentKeys.lists(userId), 'listKnowledgeChecks', req] as const,
  listOralKnowledgeChecks: (userId: UserId, req: ListOralKnowledgeChecksRequest) =>
    [
      ...knowledgeCheckContentKeys.question(userId, req.params.questionId),
      'listOralKnowledgeChecks',
      req,
    ] as const,
  listKnowledgeCheckRevisions: (userId: UserId, req: ListKnowledgeCheckRevisionsRequest) =>
    [
      ...knowledgeCheckContentKeys.question(userId, req.params.questionId),
      'listKnowledgeCheckRevisions',
      req,
    ] as const,
}
