import {
  ChamberOwnerParams,
  WebsiteParams,
} from '@inzpro/api-contracts/modules/admin-contacts/requests'
import { getChamberContactsQueryOptions } from '@inzpro/queries/modules/admin-contacts/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { WebsitePage } from '~admin/features/contacts/WebsitePage'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute(
  '/_authenticated/_staff/chamber-contacts/$ownerKind/$ownerId_/websites/$websiteId',
)({
  params: {
    parse: params =>
      Schema.decodeUnknownSync(
        Schema.Struct({ ...ChamberOwnerParams.fields, ...WebsiteParams.fields }),
      )(params),
  },
  loader: ({ context: { queryClient, session }, params }) => {
    void queryClient
      .query(getChamberContactsQueryOptions(apiHttpClient, session.user.id, { params }))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['contacts.editWebsite']() }) }),
  staticData: { backLabel: m['contacts.editWebsite'] },
  component: WebsitePage,
})
