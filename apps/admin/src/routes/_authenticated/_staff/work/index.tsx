import {
  listWorkItemsQueryOptions,
  listWorkAssigneesQueryOptions,
  listWorkPathsQueryOptions,
} from '@inzpro/queries/modules/work-items/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { QueuePage } from '~admin/features/work/QueuePage'
import { workRequest, QueueSearch } from '~admin/features/work/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/work/')({
  validateSearch: Schema.toStandardSchemaV1(QueueSearch),
  loaderDeps: ({ search }) => search,
  loader: ({ context: { queryClient, session }, deps }) => {
    void queryClient
      .query(listWorkItemsQueryOptions(apiHttpClient, session.user.id, workRequest(deps)))
      .catch(constVoid)
    void queryClient
      .query(listWorkAssigneesQueryOptions(apiHttpClient, session.user.id))
      .catch(constVoid)
    void queryClient
      .query(listWorkPathsQueryOptions(apiHttpClient, session.user.id))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['work.title']() }) }),
  component: QueuePage,
  staticData: { backLabel: m['work.title'] },
})
