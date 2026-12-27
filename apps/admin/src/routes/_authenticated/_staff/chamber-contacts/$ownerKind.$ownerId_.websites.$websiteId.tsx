import {
  ChamberOwnerParams,
  WebsiteParams,
} from '@inzpro/api-contracts/modules/admin-contacts/requests'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { seo } from '~admin/config/app'
import { WebsitePage } from '~admin/features/contacts/WebsitePage'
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
  head: () => ({ meta: seo({ title: m['contacts.editWebsite']() }) }),
  staticData: { backLabel: m['contacts.editWebsite'] },
  component: WebsitePage,
})
