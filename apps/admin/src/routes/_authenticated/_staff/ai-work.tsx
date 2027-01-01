import { hasContentAccess } from '@inzpro/domain/common/permission'
import { editorialQueuesQueryOptions } from '@inzpro/queries/modules/content-proposals/queries'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { EditorialQueuesPage } from '~admin/features/content/EditorialQueuesPage'
import { EditorialSearch } from '~admin/features/content/utils/editorial-search'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/ai-work')({
  validateSearch: Schema.toStandardSchemaV1(EditorialSearch),
  beforeLoad: ({ context: { session } }) => {
    if (!hasContentAccess(session)) {
      throw redirect({ to: '/', replace: true })
    }
  },
  loaderDeps: ({ search }) => search,
  loader: ({ context: { queryClient, session }, deps }) => {
    void queryClient
      .query(editorialQueuesQueryOptions(apiHttpClient, session.user.id, { payload: deps }))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['aiWork.title']() }) }),
  staticData: { backLabel: m['aiWork.title'] },
  component: EditorialQueuesPage,
})
