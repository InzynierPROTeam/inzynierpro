import { getManagedChambersQueryOptions } from '@inzpro/queries/modules/admin-chambers/queries'
import { createFileRoute } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { NewExamSessionPage } from '~admin/features/examSessions/NewExamSessionPage'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/exam-sessions/add')({
  loader: ({ context: { queryClient, session } }) => {
    void queryClient
      .query(getManagedChambersQueryOptions(apiHttpClient, session.user.id))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['examSessions.add']() }) }),
  staticData: { backLabel: m['examSessions.add'] },
  component: NewExamSessionPage,
})
