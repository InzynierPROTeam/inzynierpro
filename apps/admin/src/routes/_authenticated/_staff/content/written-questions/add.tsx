import { contentEditPermission, hasPermission } from '@inzpro/domain/common/permission'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { seo } from '~admin/config/app'
import { NewQuestionPage } from '~admin/features/writtenContent/NewQuestionPage'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/content/written-questions/add')({
  beforeLoad: ({ context: { session } }) => {
    if (!hasPermission(session, contentEditPermission)) {
      throw redirect({ to: '/content/written-questions', replace: true })
    }
  },
  head: () => ({ meta: seo({ title: m['writtenContent.addTitle']() }) }),
  component: NewQuestionPage,
})
