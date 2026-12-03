import { createFileRoute } from '@tanstack/react-router'
import { seo } from '~platform/config/app'
import { OralQuestionNotesPage } from '~platform/features/oralQuestionNotes/OralQuestionNotesPage'

export const Route = createFileRoute('/(app)/_authenticated/_onboarded/_oralValid/ustny/notatki')({
  staticData: { backLabel: 'Notatki' },
  component: OralQuestionNotesPage,
  head: () => ({ meta: seo({ title: 'Notatki' }) }),
})
