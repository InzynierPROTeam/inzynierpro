import {
  type GetCatalogueDocumentFragmentRequest,
  type GetCatalogueDocumentPdfRequest,
  type GetCatalogueDocumentSectionsRequest,
  type SearchDocumentUnitsRequest,
  type ListContentDocumentsRequest,
  type ListContentPathsRequest,
} from '@inzpro/api-client/modules/content-catalogue'
import { type UserId } from '@inzpro/domain/modules/identity/user'

export const contentCatalogueKeys = {
  all: ['content-catalogue'] as const,
  account: (userId: UserId) => [...contentCatalogueKeys.all, 'account', userId] as const,
  choices: (userId: UserId) => [...contentCatalogueKeys.account(userId), 'choices'] as const,
  documents: (userId: UserId) => [...contentCatalogueKeys.choices(userId), 'documents'] as const,
  searchDocumentUnits: (userId: UserId, req: SearchDocumentUnitsRequest) =>
    [...contentCatalogueKeys.documents(userId), 'searchDocumentUnits', req] as const,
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
