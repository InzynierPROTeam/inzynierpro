import * as syllabi from '@inzpro/api-client/modules/admin-syllabi'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { HttpClient } from 'effect/http'
import { effectQueryOptions } from '~queries/lib/effect-query-options.js'

import { adminSyllabiKeys } from './keys.js'

export const getSyllabusOptionsQueryOptions = (
  client: HttpClient.HttpClient,
  userId: UserId,
  req: syllabi.GetSyllabusOptionsRequest = {},
) =>
  effectQueryOptions(
    adminSyllabiKeys.getSyllabusOptions(userId, req),
    syllabi.getSyllabusOptions(req),
    client,
  )

export const listSyllabusEditionsQueryOptions = (
  client: HttpClient.HttpClient,
  userId: UserId,
  req: syllabi.ListSyllabusEditionsRequest,
) =>
  effectQueryOptions(
    adminSyllabiKeys.listSyllabusEditions(userId, req),
    syllabi.listSyllabusEditions(req),
    client,
  )

export const getSyllabusEditionQueryOptions = (
  client: HttpClient.HttpClient,
  userId: UserId,
  req: syllabi.GetSyllabusEditionRequest,
) =>
  effectQueryOptions(
    adminSyllabiKeys.getSyllabusEdition(userId, req),
    syllabi.getSyllabusEdition(req),
    client,
  )

export const lookupCitationQueryOptions = (
  client: HttpClient.HttpClient,
  userId: UserId,
  req: syllabi.LookupCitationRequest,
) =>
  effectQueryOptions(
    adminSyllabiKeys.lookupCitation(userId, req),
    syllabi.lookupCitation(req),
    client,
  )

export const getScopedPathQueryOptions = (
  client: HttpClient.HttpClient,
  userId: UserId,
  req: syllabi.GetScopedPathRequest,
) =>
  effectQueryOptions(
    adminSyllabiKeys.getScopedPath(userId, req),
    syllabi.getScopedPath(req),
    client,
  )
