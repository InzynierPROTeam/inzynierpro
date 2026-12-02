import { processGuideQueryOptions } from '@inzpro/queries/modules/qualification-process/queries'
import { createFileRoute } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { ProcessGuidePage } from '~platform/features/processGuide/ProcessGuidePage'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute('/(app)/_authenticated/_onboarded/przewodnik')({
  loader: ({ context: { queryClient, session, selectedPath } }) => {
    void queryClient
      .query(
        processGuideQueryOptions(apiHttpClient, session.user.id, {
          params: { qualificationPathId: selectedPath.id },
        }),
      )
      .catch(constVoid)
  },
  staticData: { backLabel: 'Przewodnik' },
  component: ProcessGuidePage,
  head: () => ({ meta: seo({ title: 'Przewodnik po uprawnieniach' }) }),
})
