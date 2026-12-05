import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { BackLink } from '~platform/components/BackLink'
import { OralQuestionNoteList } from '~platform/features/oralQuestionNotes/components/OralQuestionNoteList'

import { oralCategoryQuestionNotesRouteApi } from '../utils'
import { OralCategoryTitle } from './OralCategoryTitle'

export const OralCategoryQuestionNotesSection = () => {
  const { id } = oralCategoryQuestionNotesRouteApi.useParams()

  return (
    <section className="app-layout-section @container gap-8">
      <div className="flex flex-col gap-3">
        <BackLink fallback={{ to: '/ustny/kategoria/$id', params: { id } }} />
        <SectionHeader>
          <SectionHeaderContent>
            <SectionHeaderTitle render={<h1 />}>Notatki z kategorii</SectionHeaderTitle>
            <SectionHeaderDescription>
              <OralCategoryTitle categoryId={id} />
            </SectionHeaderDescription>
          </SectionHeaderContent>
        </SectionHeader>
      </div>
      <OralQuestionNoteList categoryId={id} />
    </section>
  )
}
