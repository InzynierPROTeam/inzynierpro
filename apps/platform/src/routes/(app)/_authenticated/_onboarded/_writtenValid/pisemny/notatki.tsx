import { questionNotesInfiniteQueryOptions } from '@inzpro/queries/modules/written-study/queries'
import { createFileRoute } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { QuestionNotesPage } from '~platform/features/questionNotes/QuestionNotesPage'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute(
  '/(app)/_authenticated/_onboarded/_writtenValid/pisemny/notatki',
)({
  loader: ({ context: { queryClient, session, selectedPath } }) => {
    void queryClient
      .infiniteQuery(
        questionNotesInfiniteQueryOptions(apiHttpClient, session.user.id, {
          params: { qualificationPathId: selectedPath.id },
          query: {},
        }),
      )
      .catch(constVoid)
  },
  staticData: { backLabel: 'Notatki' },
  component: QuestionNotesPage,
  head: () => ({ meta: seo({ title: 'Notatki' }) }),
})
