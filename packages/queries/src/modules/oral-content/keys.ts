import {
  type GetOralQuestionRequest,
  type GetOralRevisionRequest,
  type ListOralCategoriesRequest,
  type ListOralChambersRequest,
  type ListOralQuestionsRequest,
  type ListOralRegionalLinksRequest,
  type ListOralRevisionsRequest,
  type ListOralStructureChangesRequest,
  type ListOralWorkItemsRequest,
} from '@inzpro/api-client/modules/oral-content'
import { type UserId } from '@inzpro/domain/modules/identity/user'
import { type OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'

export const oralContentKeys = {
  all: ['oral-content'] as const,
  account: (userId: UserId) => [...oralContentKeys.all, 'account', userId] as const,
  lists: (userId: UserId) => [...oralContentKeys.account(userId), 'lists'] as const,
  question: (userId: UserId, questionId: OralQuestionId) =>
    [...oralContentKeys.account(userId), 'question', questionId] as const,
  choices: (userId: UserId) => [...oralContentKeys.account(userId), 'choices'] as const,
  listOralQuestions: (userId: UserId, req: ListOralQuestionsRequest) =>
    [...oralContentKeys.lists(userId), 'listOralQuestions', req] as const,
  getOralQuestion: (userId: UserId, req: GetOralQuestionRequest) =>
    [...oralContentKeys.question(userId, req.params.questionId), 'getOralQuestion', req] as const,
  listOralRevisions: (userId: UserId, req: ListOralRevisionsRequest) =>
    [...oralContentKeys.question(userId, req.params.questionId), 'listOralRevisions', req] as const,
  getOralRevision: (userId: UserId, req: GetOralRevisionRequest) =>
    [...oralContentKeys.question(userId, req.params.questionId), 'getOralRevision', req] as const,
  listOralStructureChanges: (userId: UserId, req: ListOralStructureChangesRequest) =>
    [
      ...oralContentKeys.question(userId, req.params.questionId),
      'listOralStructureChanges',
      req,
    ] as const,
  listOralWorkItems: (userId: UserId, req: ListOralWorkItemsRequest) =>
    [...oralContentKeys.question(userId, req.params.questionId), 'listOralWorkItems', req] as const,
  listOralRegionalLinks: (userId: UserId, req: ListOralRegionalLinksRequest) =>
    [
      ...oralContentKeys.question(userId, req.params.questionId),
      'listOralRegionalLinks',
      req,
    ] as const,
  listOralCategories: (userId: UserId, req: ListOralCategoriesRequest) =>
    [...oralContentKeys.choices(userId), 'listOralCategories', req] as const,
  listOralChambers: (userId: UserId, req: ListOralChambersRequest) =>
    [...oralContentKeys.choices(userId), 'listOralChambers', req] as const,
}
