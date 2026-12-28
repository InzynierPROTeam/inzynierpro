import { isTeamRole } from '@inzpro/domain/common/role'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { ConsentPage } from '~admin/features/oauth/ConsentPage'
import { oauthClientQueryOptions } from '~admin/features/oauth/lib/client-query-options'
import { ConsentSearch } from '~admin/features/oauth/validation'
import { FocusedLayout } from '~admin/layout/FocusedLayout'
import { m } from '~admin/paraglide/messages.js'

const ConsentRoute = () => (
  <FocusedLayout>
    <ConsentPage />
  </FocusedLayout>
)

export const Route = createFileRoute('/_authenticated/oauth/consent')({
  validateSearch: Schema.toStandardSchemaV1(ConsentSearch),
  beforeLoad: ({ context: { session } }) => {
    if (!isTeamRole(session.role)) {
      throw redirect({ to: '/no-access', replace: true })
    }
  },
  loaderDeps: ({ search }) => search,
  loader: ({ context: { queryClient }, deps }) => {
    void queryClient.query(oauthClientQueryOptions(deps.client_id)).catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['oauthConsent.pageTitle']() }) }),
  component: ConsentRoute,
})
