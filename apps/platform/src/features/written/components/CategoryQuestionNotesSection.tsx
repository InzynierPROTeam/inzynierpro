import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { BackLink } from '~platform/components/BackLink'
import { QuestionNoteList } from '~platform/features/questionNotes/components/QuestionNoteList'

import { categoryQuestionNotesRouteApi } from '../utils'
import { CategoryTitle } from './CategoryTitle'

export const CategoryQuestionNotesSection = () => {
  const { id } = categoryQuestionNotesRouteApi.useParams()

  return (
    <section className="app-layout-section @container gap-8">
      <div className="flex flex-col gap-3">
        <BackLink fallback={{ to: '/pisemny/kategoria/$id', params: { id } }} />
        <SectionHeader>
          <SectionHeaderContent>
            <SectionHeaderTitle render={<h1 />}>Notatki z kategorii</SectionHeaderTitle>
            <SectionHeaderDescription>
              <CategoryTitle categoryId={id} />
            </SectionHeaderDescription>
          </SectionHeaderContent>
        </SectionHeader>
      </div>
      <QuestionNoteList documentId={id} />
    </section>
  )
}
