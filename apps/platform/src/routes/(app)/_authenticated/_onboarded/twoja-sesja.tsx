import { myChamberQueryOptions } from '@inzpro/queries/modules/preparation/queries'
import {
  checklistQueryOptions,
  processGuideQueryOptions,
} from '@inzpro/queries/modules/qualification-process/queries'
import { createFileRoute } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { ExamSessionPage } from '~platform/features/start/ExamSessionPage'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute('/(app)/_authenticated/_onboarded/twoja-sesja')({
  loader: ({ context: { queryClient, session, selectedPath } }) => {
    const req = { params: { qualificationPathId: selectedPath.id } }

    void queryClient
      .query(processGuideQueryOptions(apiHttpClient, session.user.id, req))
      .catch(constVoid)
    void queryClient
      .query(checklistQueryOptions(apiHttpClient, session.user.id, req))
      .catch(constVoid)
    void queryClient
      .query(myChamberQueryOptions(apiHttpClient, session.user.id, req))
      .catch(constVoid)
  },
  staticData: { backLabel: 'Twoja sesja' },
  component: ExamSessionPage,
  head: () => ({ meta: seo({ title: 'Twoja sesja' }) }),
})
