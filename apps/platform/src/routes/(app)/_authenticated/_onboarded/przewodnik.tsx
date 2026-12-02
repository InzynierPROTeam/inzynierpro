import {
  checklistQueryOptions,
  processGuideQueryOptions,
} from '@inzpro/queries/modules/qualification-process/queries'
import { createFileRoute } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { ProcessGuidePage } from '~platform/features/processGuide/ProcessGuidePage'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute('/(app)/_authenticated/_onboarded/przewodnik')({
  loader: ({ context: { queryClient, session, selectedPath } }) => {
    const req = { params: { qualificationPathId: selectedPath.id } }

    void queryClient
      .query(processGuideQueryOptions(apiHttpClient, session.user.id, req))
      .catch(constVoid)
    void queryClient
      .query(checklistQueryOptions(apiHttpClient, session.user.id, req))
      .catch(constVoid)
  },
  staticData: { backLabel: 'Przewodnik' },
  component: ProcessGuidePage,
  head: () => ({ meta: seo({ title: 'Przewodnik po uprawnieniach' }) }),
})
