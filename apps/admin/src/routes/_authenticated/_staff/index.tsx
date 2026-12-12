import { hasPermission, workItemsHandlePermission } from '@inzpro/domain/common/permission'
import { getWorkCountsQueryOptions } from '@inzpro/queries/modules/work-items/queries'
import { createFileRoute } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { StartPage } from '~admin/features/staff/StartPage'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/')({
  loader: ({ context: { queryClient, session } }) => {
    if (hasPermission(session, workItemsHandlePermission)) {
      void queryClient
        .query(getWorkCountsQueryOptions(apiHttpClient, session.user.id))
        .catch(constVoid)
    }
  },
  head: () => ({ meta: seo({ title: m['nav.start']() }) }),
  component: StartPage,
  staticData: { backLabel: m['nav.start'] },
})
