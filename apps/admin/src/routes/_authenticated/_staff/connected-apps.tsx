import { connectedAppsQueryOptions } from '@inzpro/queries/modules/connected-apps/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { ConnectedAppsPage } from '~admin/features/connectedApps/ConnectedAppsPage'
import { connectedAppsRequest } from '~admin/features/connectedApps/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'
import { PageSearch } from '~admin/utils/table-search'

export const Route = createFileRoute('/_authenticated/_staff/connected-apps')({
  validateSearch: Schema.toStandardSchemaV1(PageSearch),
  loaderDeps: ({ search }) => search,
  loader: ({ context: { queryClient, session }, deps }) => {
    void queryClient
      .query(connectedAppsQueryOptions(apiHttpClient, session.user.id, connectedAppsRequest(deps)))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['connectedApps.title']() }) }),
  staticData: { backLabel: m['connectedApps.title'] },
  component: ConnectedAppsPage,
})
