import { createFileRoute } from '@tanstack/react-router'
import { seo } from '~admin/config/app'
import { StartPage } from '~admin/features/staff/StartPage'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/')({
  head: () => ({ meta: seo({ title: m['nav.start']() }) }),
  component: StartPage,
  staticData: { backLabel: m['nav.start'] },
})
