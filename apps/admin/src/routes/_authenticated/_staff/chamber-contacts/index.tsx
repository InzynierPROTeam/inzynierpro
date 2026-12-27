import { getManagedChambersQueryOptions } from '@inzpro/queries/modules/admin-chambers/queries'
import { createFileRoute } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { ContactsIndexPage } from '~admin/features/contacts/ContactsIndexPage'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/chamber-contacts/')({
  loader: ({ context: { queryClient, session } }) => {
    void queryClient
      .query(getManagedChambersQueryOptions(apiHttpClient, session.user.id))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['contacts.title']() }) }),
  staticData: { backLabel: m['contacts.title'] },
  component: ContactsIndexPage,
})
