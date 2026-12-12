import { createFileRoute } from '@tanstack/react-router'
import { seo } from '~admin/config/app'
import { TaskPage } from '~admin/features/work/TaskPage'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/work/add')({
  head: () => ({ meta: seo({ title: m['work.add']() }) }),
  component: TaskPage,
})
