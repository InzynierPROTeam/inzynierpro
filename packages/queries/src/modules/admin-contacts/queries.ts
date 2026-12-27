import * as contacts from '@inzpro/api-client/modules/admin-contacts'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { HttpClient } from 'effect/http'
import { effectQueryOptions } from '~queries/lib/effect-query-options.js'

import { adminContactsKeys } from './keys.js'

export const getChamberContactsQueryOptions = (
  client: HttpClient.HttpClient,
  userId: UserId,
  req: contacts.GetChamberContactsRequest,
) =>
  effectQueryOptions(
    adminContactsKeys.getChamberContacts(userId, req),
    contacts.getChamberContacts(req),
    client,
  )
