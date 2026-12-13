import { contentEditPermission, hasPermission } from '@inzpro/domain/common/permission'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { seo } from '~admin/config/app'
import { NewOralQuestionPage } from '~admin/features/oralContent/NewOralQuestionPage'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/content/oral-questions/add')({
  beforeLoad: ({ context: { session } }) => {
    if (!hasPermission(session, contentEditPermission)) {
      throw redirect({ to: '/content/oral-questions', replace: true })
    }
  },
  head: () => ({ meta: seo({ title: m['oralContent.addTitle']() }) }),
  component: NewOralQuestionPage,
})
