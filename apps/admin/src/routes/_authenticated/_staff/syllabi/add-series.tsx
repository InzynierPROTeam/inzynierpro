import { getSyllabusOptionsQueryOptions } from '@inzpro/queries/modules/admin-syllabi/queries'
import { createFileRoute } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { NewSeriesPage } from '~admin/features/syllabi/NewSeriesPage'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/syllabi/add-series')({
  loader: ({ context: { queryClient, session } }) => {
    void queryClient
      .query(getSyllabusOptionsQueryOptions(apiHttpClient, session.user.id))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['syllabi.addSeries']() }) }),
  staticData: { backLabel: m['syllabi.addSeries'] },
  component: NewSeriesPage,
})
