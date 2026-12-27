import { createFileRoute } from '@tanstack/react-router'
import { seo } from '~admin/config/app'
import { NewKindPage } from '~admin/features/pathCatalogue/NewKindPage'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/qualification-kinds/add')({
  head: () => ({ meta: seo({ title: m['pathCatalogue.addKind']() }) }),
  staticData: { backLabel: m['pathCatalogue.addKind'] },
  component: NewKindPage,
})
