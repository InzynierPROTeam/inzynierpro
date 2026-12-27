import { createFileRoute } from '@tanstack/react-router'
import { seo } from '~admin/config/app'
import { NewScopePage } from '~admin/features/pathCatalogue/NewScopePage'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/qualification-scopes/add')({
  head: () => ({ meta: seo({ title: m['pathCatalogue.addScope']() }) }),
  staticData: { backLabel: m['pathCatalogue.addScope'] },
  component: NewScopePage,
})
