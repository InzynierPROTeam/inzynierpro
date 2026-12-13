import type {
  GetCatalogueDocumentFragmentRequest,
  GetCatalogueDocumentPdfRequest,
  GetCatalogueDocumentSectionsRequest,
  GetWrittenQuestionRequest,
  GetWrittenRevisionRequest,
  ListContentDocumentsRequest,
  ListContentPathsRequest,
  ListQuestionPathChangesRequest,
  ListQuestionWorkItemsRequest,
  ListWrittenQuestionsRequest,
  ListWrittenRevisionsRequest,
} from '@inzpro/api-client/modules/content-catalogue'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'

export const contentCatalogueKeys = {
  all: ['content-catalogue'] as const,
  account: (userId: UserId) => [...contentCatalogueKeys.all, 'account', userId] as const,
  lists: (userId: UserId) => [...contentCatalogueKeys.account(userId), 'lists'] as const,
  question: (userId: UserId, questionId: WrittenQuestionId) =>
    [...contentCatalogueKeys.account(userId), 'question', questionId] as const,
  choices: (userId: UserId) => [...contentCatalogueKeys.account(userId), 'choices'] as const,
  documents: (userId: UserId) => [...contentCatalogueKeys.choices(userId), 'documents'] as const,
  listWrittenQuestions: (userId: UserId, req: ListWrittenQuestionsRequest) =>
    [...contentCatalogueKeys.lists(userId), 'listWrittenQuestions', req] as const,
  getWrittenQuestion: (userId: UserId, req: GetWrittenQuestionRequest) =>
    [
      ...contentCatalogueKeys.question(userId, req.params.questionId),
      'getWrittenQuestion',
      req,
    ] as const,
  listWrittenRevisions: (userId: UserId, req: ListWrittenRevisionsRequest) =>
    [
      ...contentCatalogueKeys.question(userId, req.params.questionId),
      'listWrittenRevisions',
      req,
    ] as const,
  getWrittenRevision: (userId: UserId, req: GetWrittenRevisionRequest) =>
    [
      ...contentCatalogueKeys.question(userId, req.params.questionId),
      'getWrittenRevision',
      req,
    ] as const,
  listQuestionPathChanges: (userId: UserId, req: ListQuestionPathChangesRequest) =>
    [
      ...contentCatalogueKeys.question(userId, req.params.questionId),
      'listQuestionPathChanges',
      req,
    ] as const,
  listQuestionWorkItems: (userId: UserId, req: ListQuestionWorkItemsRequest) =>
    [
      ...contentCatalogueKeys.question(userId, req.params.questionId),
      'listQuestionWorkItems',
      req,
    ] as const,
  listContentDocuments: (userId: UserId, req: ListContentDocumentsRequest) =>
    [...contentCatalogueKeys.documents(userId), 'listContentDocuments', req] as const,
  getCatalogueDocumentFragment: (userId: UserId, req: GetCatalogueDocumentFragmentRequest) =>
    [...contentCatalogueKeys.documents(userId), 'getCatalogueDocumentFragment', req] as const,
  getCatalogueDocumentSections: (userId: UserId, req: GetCatalogueDocumentSectionsRequest) =>
    [...contentCatalogueKeys.documents(userId), 'getCatalogueDocumentSections', req] as const,
  getCatalogueDocumentPdf: (userId: UserId, req: GetCatalogueDocumentPdfRequest) =>
    [...contentCatalogueKeys.documents(userId), 'getCatalogueDocumentPdf', req] as const,
  listContentPaths: (userId: UserId, req: ListContentPathsRequest) =>
    [...contentCatalogueKeys.choices(userId), 'listContentPaths', req] as const,
}
