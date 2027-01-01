import { hasContentAccess } from '@inzpro/domain/common/permission'
import { generalGuidelines } from '@inzpro/domain/modules/guidelines/guidelines'
import {
  currentGuidelinesQueryOptions,
  guidelinesVersionQueryOptions,
  guidelinesVersionsQueryOptions,
} from '@inzpro/queries/modules/editorial-guidelines/queries'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { GuidelinesPage } from '~admin/features/guidelines/GuidelinesPage'
import {
  comparableVersionsRequest,
  GuidelinesSearch,
  historyRequest,
} from '~admin/features/guidelines/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/editorial-guidelines')({
  validateSearch: Schema.toStandardSchemaV1(GuidelinesSearch),
  beforeLoad: ({ context: { session } }) => {
    if (!hasContentAccess(session)) {
      throw redirect({ to: '/', replace: true })
    }
  },
  loaderDeps: ({ search }) => search,
  remountDeps: ({ search }) => search.kind ?? generalGuidelines,
  loader: ({ context: { queryClient, session }, deps }) => {
    const userId = session.user.id
    const kind = deps.kind ?? generalGuidelines

    void queryClient
      .query(currentGuidelinesQueryOptions(apiHttpClient, userId, { params: { kind } }))
      .catch(constVoid)
    void queryClient
      .query(guidelinesVersionsQueryOptions(apiHttpClient, userId, historyRequest(deps)))
      .catch(constVoid)
    void queryClient
      .query(guidelinesVersionsQueryOptions(apiHttpClient, userId, comparableVersionsRequest(kind)))
      .catch(constVoid)

    if (deps.left !== undefined && deps.right !== undefined) {
      for (const number of [deps.left, deps.right]) {
        void queryClient
          .query(guidelinesVersionQueryOptions(apiHttpClient, userId, { params: { kind, number } }))
          .catch(constVoid)
      }
    }
  },
  head: () => ({ meta: seo({ title: m['guidelines.title']() }) }),
  staticData: { backLabel: m['guidelines.title'] },
  component: GuidelinesPage,
})
