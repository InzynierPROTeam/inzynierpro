import {
  getDocumentPackageCandidates,
  type GetDocumentPackageCandidatesRequest,
  getPathScope,
  type GetPathScopeRequest,
  getDocumentPdf,
  type GetDocumentPdfRequest,
  getDocumentQuestionCounts,
  type GetDocumentQuestionCountsRequest,
  getLinkedOralQuestions,
  type GetLinkedOralQuestionsRequest,
  getLinkedWrittenQuestions,
  type GetLinkedWrittenQuestionsRequest,
  getDocumentSections,
  type GetDocumentSectionsRequest,
  getReferenceDocument,
  getReferenceDocuments,
  type GetReferenceDocumentRequest,
  type GetReferenceDocumentsRequest,
} from '@inzpro/api-client/modules/learning-content'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { HttpClient } from 'effect/http'
import {
  effectInfiniteQueryOptions,
  effectQueryOptions,
} from '~queries/lib/effect-query-options.js'

import { learningContentKeys } from './keys.js'

export const referenceDocumentsInfiniteQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetReferenceDocumentsRequest,
) =>
  effectInfiniteQueryOptions(
    learningContentKeys.getReferenceDocumentsInfinite(userId, req),
    cursor => getReferenceDocuments({ ...req, query: { ...req.query, cursor } }),
    httpClient,
    req.query.cursor,
  )

export const referenceDocumentQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetReferenceDocumentRequest,
) =>
  effectQueryOptions(
    learningContentKeys.getReferenceDocument(userId, req),
    getReferenceDocument(req),
    httpClient,
  )

export const documentSectionsQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetDocumentSectionsRequest,
) =>
  effectQueryOptions(
    learningContentKeys.getDocumentSections(userId, req),
    getDocumentSections(req),
    httpClient,
  )

export const documentPdfQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetDocumentPdfRequest,
) =>
  effectQueryOptions(
    learningContentKeys.getDocumentPdf(userId, req),
    getDocumentPdf(req),
    httpClient,
  )

export const documentPackageCandidatesQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetDocumentPackageCandidatesRequest,
) =>
  effectQueryOptions(
    learningContentKeys.getDocumentPackageCandidates(userId, req),
    getDocumentPackageCandidates(req),
    httpClient,
  )

export const documentQuestionCountsQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetDocumentQuestionCountsRequest,
) =>
  effectQueryOptions(
    learningContentKeys.getDocumentQuestionCounts(userId, req),
    getDocumentQuestionCounts(req),
    httpClient,
  )

export const linkedWrittenQuestionsInfiniteQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetLinkedWrittenQuestionsRequest,
) =>
  effectInfiniteQueryOptions(
    learningContentKeys.getLinkedWrittenQuestionsInfinite(userId, req),
    cursor => getLinkedWrittenQuestions({ ...req, query: { ...req.query, cursor } }),
    httpClient,
    req.query.cursor,
  )

export const linkedOralQuestionsInfiniteQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetLinkedOralQuestionsRequest,
) =>
  effectInfiniteQueryOptions(
    learningContentKeys.getLinkedOralQuestionsInfinite(userId, req),
    cursor => getLinkedOralQuestions({ ...req, query: { ...req.query, cursor } }),
    httpClient,
    req.query.cursor,
  )

export const pathScopeQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetPathScopeRequest,
) =>
  effectQueryOptions(learningContentKeys.getPathScope(userId, req), getPathScope(req), httpClient)
