import { ChamberOwnerParams } from '@inzpro/api-contracts/modules/admin-contacts/requests'
import { getManagedChambersQueryOptions } from '@inzpro/queries/modules/admin-chambers/queries'
import { getChamberContactsQueryOptions } from '@inzpro/queries/modules/admin-contacts/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { ContactsPage } from '~admin/features/contacts/ContactsPage'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/chamber-contacts/$ownerKind/$ownerId')(
  {
    params: { parse: params => Schema.decodeUnknownSync(ChamberOwnerParams)(params) },
    loader: ({ context: { queryClient, session }, params }) => {
      void queryClient
        .query(getChamberContactsQueryOptions(apiHttpClient, session.user.id, { params }))
        .catch(constVoid)
      void queryClient
        .query(getManagedChambersQueryOptions(apiHttpClient, session.user.id))
        .catch(constVoid)
    },
    head: () => ({ meta: seo({ title: m['contacts.title']() }) }),
    staticData: { backLabel: m['contacts.title'] },
    component: ContactsPage,
  },
)
