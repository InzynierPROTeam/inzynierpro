import { createFileRoute } from '@tanstack/react-router'
import { seo } from '~admin/config/app'
import { NewRelocationPage } from '~admin/features/sources/NewRelocationPage'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute(
  '/_authenticated/_staff/sources/editions/$editionId/relocations/add',
)({
  head: () => ({ meta: seo({ title: m['sources.recordMove']() }) }),
  component: NewRelocationPage,
})
