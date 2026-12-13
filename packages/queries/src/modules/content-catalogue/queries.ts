import {
  listWrittenQuestions,
  type ListWrittenQuestionsRequest,
  getWrittenQuestion,
  type GetWrittenQuestionRequest,
  listWrittenRevisions,
  type ListWrittenRevisionsRequest,
  getWrittenRevision,
  type GetWrittenRevisionRequest,
  listQuestionPathChanges,
  type ListQuestionPathChangesRequest,
  listQuestionWorkItems,
  type ListQuestionWorkItemsRequest,
  listContentDocuments,
  type ListContentDocumentsRequest,
  listContentPaths,
  type ListContentPathsRequest,
  getCatalogueDocumentFragment,
  type GetCatalogueDocumentFragmentRequest,
  getCatalogueDocumentPdf,
  type GetCatalogueDocumentPdfRequest,
  getCatalogueDocumentSections,
  type GetCatalogueDocumentSectionsRequest,
} from '@inzpro/api-client/modules/content-catalogue'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { HttpClient } from 'effect/http'
import { effectQueryOptions } from '~queries/lib/effect-query-options.js'

import { contentCatalogueKeys } from './keys.js'

export const listWrittenQuestionsQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: ListWrittenQuestionsRequest = { query: {} },
) =>
  effectQueryOptions(
    contentCatalogueKeys.listWrittenQuestions(userId, req),
    listWrittenQuestions(req),
    httpClient,
  )

export const getWrittenQuestionQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetWrittenQuestionRequest,
) =>
  effectQueryOptions(
    contentCatalogueKeys.getWrittenQuestion(userId, req),
    getWrittenQuestion(req),
    httpClient,
  )

export const listWrittenRevisionsQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: ListWrittenRevisionsRequest,
) =>
  effectQueryOptions(
    contentCatalogueKeys.listWrittenRevisions(userId, req),
    listWrittenRevisions(req),
    httpClient,
  )

export const getWrittenRevisionQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetWrittenRevisionRequest,
) =>
  effectQueryOptions(
    contentCatalogueKeys.getWrittenRevision(userId, req),
    getWrittenRevision(req),
    httpClient,
  )

export const listQuestionPathChangesQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: ListQuestionPathChangesRequest,
) =>
  effectQueryOptions(
    contentCatalogueKeys.listQuestionPathChanges(userId, req),
    listQuestionPathChanges(req),
    httpClient,
  )

export const listQuestionWorkItemsQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: ListQuestionWorkItemsRequest,
) =>
  effectQueryOptions(
    contentCatalogueKeys.listQuestionWorkItems(userId, req),
    listQuestionWorkItems(req),
    httpClient,
  )

export const listContentDocumentsQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: ListContentDocumentsRequest = { query: {} },
) =>
  effectQueryOptions(
    contentCatalogueKeys.listContentDocuments(userId, req),
    listContentDocuments(req),
    httpClient,
  )

export const listContentPathsQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: ListContentPathsRequest = { query: {} },
) =>
  effectQueryOptions(
    contentCatalogueKeys.listContentPaths(userId, req),
    listContentPaths(req),
    httpClient,
  )

export const getCatalogueDocumentFragmentQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetCatalogueDocumentFragmentRequest,
) =>
  effectQueryOptions(
    contentCatalogueKeys.getCatalogueDocumentFragment(userId, req),
    getCatalogueDocumentFragment(req),
    httpClient,
  )

export const getCatalogueDocumentSectionsQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetCatalogueDocumentSectionsRequest,
) =>
  effectQueryOptions(
    contentCatalogueKeys.getCatalogueDocumentSections(userId, req),
    getCatalogueDocumentSections(req),
    httpClient,
  )

export const getCatalogueDocumentPdfQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetCatalogueDocumentPdfRequest,
) =>
  effectQueryOptions(
    contentCatalogueKeys.getCatalogueDocumentPdf(userId, req),
    getCatalogueDocumentPdf(req),
    httpClient,
  )
