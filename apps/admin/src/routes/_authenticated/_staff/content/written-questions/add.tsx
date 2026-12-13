import { createFileRoute } from '@tanstack/react-router'
import { seo } from '~admin/config/app'
import { NewQuestionPage } from '~admin/features/content/NewQuestionPage'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/content/written-questions/add')({
  head: () => ({ meta: seo({ title: m['content.addTitle']() }) }),
  component: NewQuestionPage,
})
