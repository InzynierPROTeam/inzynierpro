import { hasPermission, sourcesManagePermission } from '@inzpro/domain/common/permission'
import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'
import { seo } from '~admin/config/app'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/specializations')({
  beforeLoad: ({ context: { session } }) => {
    if (!hasPermission(session, sourcesManagePermission)) {
      throw redirect({ to: '/', replace: true })
    }
  },
  head: () => ({ meta: seo({ title: m['pathCatalogue.specializations']() }) }),
  component: Outlet,
})
