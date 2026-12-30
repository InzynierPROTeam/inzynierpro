import { hasPermission, contentEditPermission } from '@inzpro/domain/common/permission'
import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'
import { seo } from '~admin/config/app'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/candidates')({
  beforeLoad: ({ context: { session } }) => {
    if (!hasPermission(session, contentEditPermission)) {
      throw redirect({ to: '/', replace: true })
    }
  },
  head: () => ({ meta: seo({ title: m['candidates.title']() }) }),
  component: Outlet,
})
