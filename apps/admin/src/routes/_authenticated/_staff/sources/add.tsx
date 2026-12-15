import { createFileRoute } from '@tanstack/react-router'
import { seo } from '~admin/config/app'
import { NewDocumentPage } from '~admin/features/sources/NewDocumentPage'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/sources/add')({
  head: () => ({ meta: seo({ title: m['sources.add']() }) }),
  staticData: { backLabel: m['sources.add'] },
  component: NewDocumentPage,
})
