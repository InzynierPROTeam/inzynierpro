import { createFileRoute } from '@tanstack/react-router'
import { seo } from '~admin/config/app'
import { AddMemberPage } from '~admin/features/team/AddMemberPage'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/team/add')({
  head: () => ({ meta: seo({ title: m['team.add']() }) }),
  component: AddMemberPage,
})
