import { getManagedChambersQueryOptions } from '@inzpro/queries/modules/admin-chambers/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { ChambersPage } from '~admin/features/chambers/ChambersPage'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'
import { PageSearch } from '~admin/utils/table-search'

export const Route = createFileRoute('/_authenticated/_staff/chambers/')({
  validateSearch: Schema.toStandardSchemaV1(PageSearch),
  loader: ({ context: { queryClient, session } }) => {
    void queryClient
      .query(getManagedChambersQueryOptions(apiHttpClient, session.user.id))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['chambers.title']() }) }),
  staticData: { backLabel: m['chambers.title'] },
  component: ChambersPage,
})
