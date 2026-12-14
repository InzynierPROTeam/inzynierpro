import { contentEditPermission, hasPermission } from '@inzpro/domain/common/permission'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { Schema } from 'effect'
import { seo } from '~admin/config/app'
import { prefetchCandidate } from '~admin/features/content/utils/recall'
import { RecallSearch } from '~admin/features/content/validation'
import { NewOralQuestionPage } from '~admin/features/oralContent/NewOralQuestionPage'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/content/oral-questions/add')({
  validateSearch: Schema.toStandardSchemaV1(RecallSearch),
  beforeLoad: ({ context: { session } }) => {
    if (!hasPermission(session, contentEditPermission)) {
      throw redirect({ to: '/content/oral-questions', replace: true })
    }
  },
  loaderDeps: ({ search }) => search,
  loader: ({ context: { queryClient, session }, deps }) =>
    prefetchCandidate(queryClient, session.user.id, deps),
  head: () => ({ meta: seo({ title: m['oralContent.addTitle']() }) }),
  component: NewOralQuestionPage,
})
