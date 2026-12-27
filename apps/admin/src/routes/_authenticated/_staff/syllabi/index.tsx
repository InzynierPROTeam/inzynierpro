import {
  getSyllabusOptionsQueryOptions,
  listSyllabusEditionsQueryOptions,
} from '@inzpro/queries/modules/admin-syllabi/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { SyllabiPage } from '~admin/features/syllabi/SyllabiPage'
import { syllabiPage } from '~admin/features/syllabi/utils'
import { SyllabiSearch } from '~admin/features/syllabi/validation'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/syllabi/')({
  validateSearch: Schema.toStandardSchemaV1(SyllabiSearch),
  loaderDeps: ({ search }) => search,
  loader: ({ context: { queryClient, session }, deps }) => {
    void queryClient
      .query(
        listSyllabusEditionsQueryOptions(apiHttpClient, session.user.id, {
          query: syllabiPage(deps),
        }),
      )
      .catch(constVoid)
    void queryClient
      .query(getSyllabusOptionsQueryOptions(apiHttpClient, session.user.id))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['syllabi.title']() }) }),
  staticData: { backLabel: m['syllabi.title'] },
  component: SyllabiPage,
})
