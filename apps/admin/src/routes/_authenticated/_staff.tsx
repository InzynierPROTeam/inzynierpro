import { isTeamRole } from '@inzpro/domain/common/role'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { AdminLayout } from '~admin/layout/AdminLayout'

export const Route = createFileRoute('/_authenticated/_staff')({
  beforeLoad: ({ context: { session } }) => {
    if (!isTeamRole(session.role)) {
      throw redirect({ to: '/no-access', replace: true })
    }
  },
  component: AdminLayout,
})
