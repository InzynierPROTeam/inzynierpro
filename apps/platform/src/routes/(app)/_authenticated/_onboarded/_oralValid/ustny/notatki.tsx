import { oralQuestionNotesInfiniteQueryOptions } from '@inzpro/queries/modules/oral-study/queries'
import { createFileRoute } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { OralQuestionNotesPage } from '~platform/features/oralQuestionNotes/OralQuestionNotesPage'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute('/(app)/_authenticated/_onboarded/_oralValid/ustny/notatki')({
  loader: ({ context: { queryClient, session, selectedPath } }) => {
    void queryClient
      .infiniteQuery(
        oralQuestionNotesInfiniteQueryOptions(apiHttpClient, session.user.id, {
          params: { qualificationPathId: selectedPath.id },
          query: {},
        }),
      )
      .catch(constVoid)
  },
  staticData: { backLabel: 'Notatki' },
  component: OralQuestionNotesPage,
  head: () => ({ meta: seo({ title: 'Notatki' }) }),
})
