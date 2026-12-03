import { createFileRoute } from '@tanstack/react-router'
import { seo } from '~platform/config/app'
import { QuestionNotesPage } from '~platform/features/questionNotes/QuestionNotesPage'

export const Route = createFileRoute(
  '/(app)/_authenticated/_onboarded/_writtenValid/nauka/notatki',
)({
  staticData: { backLabel: 'Notatki' },
  component: QuestionNotesPage,
  head: () => ({ meta: seo({ title: 'Notatki' }) }),
})
