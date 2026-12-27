import { ChamberOwnerParams } from '@inzpro/api-contracts/modules/admin-contacts/requests'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { seo } from '~admin/config/app'
import { NewWebsitePage } from '~admin/features/contacts/NewWebsitePage'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute(
  '/_authenticated/_staff/chambers/contacts/$ownerKind/$ownerId_/add-website',
)({
  params: { parse: params => Schema.decodeUnknownSync(ChamberOwnerParams)(params) },
  head: () => ({ meta: seo({ title: m['contacts.addWebsite']() }) }),
  staticData: { backLabel: m['contacts.addWebsite'] },
  component: NewWebsitePage,
})
