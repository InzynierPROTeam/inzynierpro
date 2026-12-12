import { hasPermission, workItemsHandlePermission } from '@inzpro/domain/common/permission'
import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/_staff/work')({
  beforeLoad: ({ context: { session } }) => {
    if (!hasPermission(session, workItemsHandlePermission)) {
      throw redirect({ to: '/', replace: true })
    }
  },
  component: Outlet,
})
