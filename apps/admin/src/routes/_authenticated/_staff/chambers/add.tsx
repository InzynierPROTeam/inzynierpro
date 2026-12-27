import { getManagedChambersQueryOptions } from '@inzpro/queries/modules/admin-chambers/queries'
import { createFileRoute } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { NewChamberPage } from '~admin/features/chambers/NewChamberPage'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/chambers/add')({
  loader: ({ context: { queryClient, session } }) => {
    void queryClient
      .query(getManagedChambersQueryOptions(apiHttpClient, session.user.id))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['chambers.add']() }) }),
  staticData: { backLabel: m['chambers.add'] },
  component: NewChamberPage,
})
