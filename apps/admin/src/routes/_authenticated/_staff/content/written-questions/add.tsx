import { contentEditPermission, hasPermission } from '@inzpro/domain/common/permission'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { Schema } from 'effect'
import { seo } from '~admin/config/app'
import { prefetchCandidate } from '~admin/features/content/utils/recall'
import { RecallSearch } from '~admin/features/content/validation'
import { NewQuestionPage } from '~admin/features/writtenContent/NewQuestionPage'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/content/written-questions/add')({
  validateSearch: Schema.toStandardSchemaV1(RecallSearch),
  beforeLoad: ({ context: { session } }) => {
    if (!hasPermission(session, contentEditPermission)) {
      throw redirect({ to: '/content/written-questions', replace: true })
    }
  },
  loaderDeps: ({ search }) => search,
  loader: ({ context: { queryClient, session }, deps }) =>
    prefetchCandidate(queryClient, session.user.id, deps),
  head: () => ({ meta: seo({ title: m['writtenContent.addTitle']() }) }),
  component: NewQuestionPage,
})
