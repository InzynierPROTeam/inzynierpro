import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { getManagedChambersQueryOptions } from '@inzpro/queries/modules/admin-chambers/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { ExamSessionPage } from '~admin/features/examSessions/ExamSessionPage'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/exam-sessions/$sessionId')({
  params: {
    parse: params => ({ sessionId: Schema.decodeSync(ExamSessionId)(params.sessionId) }),
  },
  loader: ({ context: { queryClient, session } }) => {
    void queryClient
      .query(getManagedChambersQueryOptions(apiHttpClient, session.user.id))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['examSessions.title']() }) }),
  staticData: { backLabel: m['examSessions.title'] },
  component: ExamSessionPage,
})
