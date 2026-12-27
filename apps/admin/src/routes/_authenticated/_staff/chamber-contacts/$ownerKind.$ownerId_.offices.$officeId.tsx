import {
  ChamberOwnerParams,
  OfficeParams,
} from '@inzpro/api-contracts/modules/admin-contacts/requests'
import { getChamberContactsQueryOptions } from '@inzpro/queries/modules/admin-contacts/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { OfficePage } from '~admin/features/contacts/OfficePage'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute(
  '/_authenticated/_staff/chamber-contacts/$ownerKind/$ownerId_/offices/$officeId',
)({
  params: {
    parse: params =>
      Schema.decodeUnknownSync(
        Schema.Struct({ ...ChamberOwnerParams.fields, ...OfficeParams.fields }),
      )(params),
  },
  loader: ({ context: { queryClient, session }, params }) => {
    void queryClient
      .query(getChamberContactsQueryOptions(apiHttpClient, session.user.id, { params }))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['contacts.editOffice']() }) }),
  staticData: { backLabel: m['contacts.editOffice'] },
  component: OfficePage,
})
