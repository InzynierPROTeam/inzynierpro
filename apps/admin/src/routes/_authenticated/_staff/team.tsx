import { hasPermission, teamManagePermission } from '@inzpro/domain/common/permission'
import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/_staff/team')({
  beforeLoad: ({ context: { session } }) => {
    if (!hasPermission(session, teamManagePermission)) {
      throw redirect({ to: '/', replace: true })
    }
  },
  component: Outlet,
})
