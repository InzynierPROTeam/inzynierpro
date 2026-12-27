import { chambersManagePermission, hasPermission } from '@inzpro/domain/common/permission'
import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'
import { seo } from '~admin/config/app'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/exam-sessions')({
  beforeLoad: ({ context: { session } }) => {
    if (!hasPermission(session, chambersManagePermission)) {
      throw redirect({ to: '/', replace: true })
    }
  },
  head: () => ({ meta: seo({ title: m['examSessions.title']() }) }),
  component: Outlet,
})
