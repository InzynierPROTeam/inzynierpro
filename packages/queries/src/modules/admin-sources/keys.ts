import type * as Sources from '@inzpro/api-client/modules/admin-sources'
import type { UserId } from '@inzpro/domain/modules/identity/user'

export const adminSourcesKeys = {
  all: ['admin-sources'] as const,
  account: (userId: UserId) => [...adminSourcesKeys.all, 'account', userId] as const,

  listDocuments: (userId: UserId, req: Sources.ListDocumentsRequest) =>
    [...adminSourcesKeys.account(userId), 'listDocuments', req] as const,
  getDocument: (userId: UserId, req: Sources.GetDocumentRequest) =>
    [...adminSourcesKeys.account(userId), 'getDocument', req] as const,
  editionLists: (userId: UserId) => [...adminSourcesKeys.account(userId), 'listEditions'] as const,
  listEditions: (userId: UserId, req: Sources.ListEditionsRequest) =>
    [...adminSourcesKeys.editionLists(userId), req] as const,
  getEdition: (userId: UserId, req: Sources.GetEditionRequest) =>
    [...adminSourcesKeys.account(userId), 'getEdition', req] as const,
  getEditionSections: (userId: UserId, req: Sources.GetEditionSectionsRequest) =>
    [...adminSourcesKeys.account(userId), 'getEditionSections', req] as const,
}
