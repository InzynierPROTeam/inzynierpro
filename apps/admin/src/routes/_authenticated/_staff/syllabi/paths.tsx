import {
  getScopedPathQueryOptions,
  getSyllabusOptionsQueryOptions,
} from '@inzpro/queries/modules/admin-syllabi/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { PathScopePage } from '~admin/features/syllabi/PathScopePage'
import { PathScopeSearch } from '~admin/features/syllabi/validation'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/syllabi/paths')({
  validateSearch: Schema.toStandardSchemaV1(PathScopeSearch),
  loaderDeps: ({ search }) => search,
  loader: ({ context: { queryClient, session }, deps }) => {
    void queryClient
      .query(getSyllabusOptionsQueryOptions(apiHttpClient, session.user.id))
      .catch(constVoid)

    if (deps.path !== undefined) {
      void queryClient
        .query(
          getScopedPathQueryOptions(apiHttpClient, session.user.id, {
            params: { pathId: deps.path },
          }),
        )
        .catch(constVoid)
    }
  },
  head: () => ({ meta: seo({ title: m['syllabi.pathOrder']() }) }),
  staticData: { backLabel: m['syllabi.pathOrder'] },
  component: PathScopePage,
})
