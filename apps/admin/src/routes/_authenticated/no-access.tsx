import { isTeamRole } from '@inzpro/domain/common/role'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { seo } from '~admin/config/app'
import { NoAccessPage } from '~admin/features/staff/NoAccessPage'
import { FocusedLayout } from '~admin/layout/FocusedLayout'
import { m } from '~admin/paraglide/messages.js'

const NoAccessRoute = () => (
  <FocusedLayout>
    <NoAccessPage />
  </FocusedLayout>
)

export const Route = createFileRoute('/_authenticated/no-access')({
  beforeLoad: ({ context: { session } }) => {
    if (isTeamRole(session.role)) {
      throw redirect({ to: '/', replace: true })
    }
  },
  head: () => ({ meta: seo({ title: m['noAccess.title']() }) }),
  component: NoAccessRoute,
})
