import {
  type GetWrittenQuestionRequest,
  type GetWrittenRevisionRequest,
  type ListWrittenPathChangesRequest,
  type ListWrittenQuestionsRequest,
  type ListWrittenRevisionsRequest,
  type ListWrittenWorkItemsRequest,
} from '@inzpro/api-client/modules/written-content'
import { type UserId } from '@inzpro/domain/modules/identity/user'
import { type WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'

export const writtenContentKeys = {
  all: ['written-content'] as const,
  account: (userId: UserId) => [...writtenContentKeys.all, 'account', userId] as const,
  lists: (userId: UserId) => [...writtenContentKeys.account(userId), 'lists'] as const,
  question: (userId: UserId, questionId: WrittenQuestionId) =>
    [...writtenContentKeys.account(userId), 'question', questionId] as const,
  listWrittenQuestions: (userId: UserId, req: ListWrittenQuestionsRequest) =>
    [...writtenContentKeys.lists(userId), 'listWrittenQuestions', req] as const,
  getWrittenQuestion: (userId: UserId, req: GetWrittenQuestionRequest) =>
    [
      ...writtenContentKeys.question(userId, req.params.questionId),
      'getWrittenQuestion',
      req,
    ] as const,
  listWrittenRevisions: (userId: UserId, req: ListWrittenRevisionsRequest) =>
    [
      ...writtenContentKeys.question(userId, req.params.questionId),
      'listWrittenRevisions',
      req,
    ] as const,
  getWrittenRevision: (userId: UserId, req: GetWrittenRevisionRequest) =>
    [
      ...writtenContentKeys.question(userId, req.params.questionId),
      'getWrittenRevision',
      req,
    ] as const,
  listWrittenPathChanges: (userId: UserId, req: ListWrittenPathChangesRequest) =>
    [
      ...writtenContentKeys.question(userId, req.params.questionId),
      'listWrittenPathChanges',
      req,
    ] as const,
  listWrittenWorkItems: (userId: UserId, req: ListWrittenWorkItemsRequest) =>
    [
      ...writtenContentKeys.question(userId, req.params.questionId),
      'listWrittenWorkItems',
      req,
    ] as const,
}
