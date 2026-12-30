import { createFileRoute } from '@tanstack/react-router'
import { seo } from '~admin/config/app'
import { AddCandidatePage } from '~admin/features/candidates/AddCandidatePage'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/candidates/add')({
  head: () => ({ meta: seo({ title: m['candidates.add']() }) }),
  component: AddCandidatePage,
})
