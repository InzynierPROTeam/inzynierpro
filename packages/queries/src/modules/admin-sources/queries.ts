import * as sources from '@inzpro/api-client/modules/admin-sources'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { HttpClient } from 'effect/http'
import { effectQueryOptions } from '~queries/lib/effect-query-options.js'

import { adminSourcesKeys } from './keys.js'

export const listDocumentsQueryOptions = (
  client: HttpClient.HttpClient,
  userId: UserId,
  req: sources.ListDocumentsRequest,
) =>
  effectQueryOptions(
    adminSourcesKeys.listDocuments(userId, req),
    sources.listDocuments(req),
    client,
  )

export const getDocumentQueryOptions = (
  client: HttpClient.HttpClient,
  userId: UserId,
  req: sources.GetDocumentRequest,
) => effectQueryOptions(adminSourcesKeys.getDocument(userId, req), sources.getDocument(req), client)

export const listRelocationsQueryOptions = (
  client: HttpClient.HttpClient,
  userId: UserId,
  req: sources.ListRelocationsRequest,
) =>
  effectQueryOptions(
    adminSourcesKeys.listRelocations(userId, req),
    sources.listRelocations(req),
    client,
  )

export const listEditionsQueryOptions = (
  client: HttpClient.HttpClient,
  userId: UserId,
  req: sources.ListEditionsRequest,
) =>
  effectQueryOptions(adminSourcesKeys.listEditions(userId, req), sources.listEditions(req), client)

export const getEditionQueryOptions = (
  client: HttpClient.HttpClient,
  userId: UserId,
  req: sources.GetEditionRequest,
) => effectQueryOptions(adminSourcesKeys.getEdition(userId, req), sources.getEdition(req), client)

export const getEditionSectionsQueryOptions = (
  client: HttpClient.HttpClient,
  userId: UserId,
  req: sources.GetEditionSectionsRequest,
) =>
  effectQueryOptions(
    adminSourcesKeys.getEditionSections(userId, req),
    sources.getEditionSections(req),
    client,
  )

export const getEliBuildQueryOptions = (
  client: HttpClient.HttpClient,
  userId: UserId,
  req: sources.GetEliBuildRequest,
) => effectQueryOptions(adminSourcesKeys.getEliBuild(userId, req), sources.getEliBuild(req), client)
