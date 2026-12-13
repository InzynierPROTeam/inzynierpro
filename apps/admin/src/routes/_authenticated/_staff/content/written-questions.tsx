import { contentEditPermission, hasPermission } from '@inzpro/domain/common/permission'
import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/_staff/content/written-questions')({
  beforeLoad: ({ context: { session } }) => {
    if (!hasPermission(session, contentEditPermission)) {
      throw redirect({ to: '/', replace: true })
    }
  },
  component: Outlet,
})
