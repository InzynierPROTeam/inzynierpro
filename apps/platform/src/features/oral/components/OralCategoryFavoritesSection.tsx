import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { BackLink } from '~platform/components/BackLink'
import { OralFavoriteQuestionList } from '~platform/features/oralFavorites/components/OralFavoriteQuestionList'

import { oralCategoryFavoritesRouteApi } from '../utils'
import { OralCategoryTitle } from './OralCategoryTitle'

export const OralCategoryFavoritesSection = () => {
  const { id } = oralCategoryFavoritesRouteApi.useParams()

  return (
    <section className="app-layout-section @container gap-8">
      <div className="flex flex-col gap-3">
        <BackLink fallback={{ to: '/ustny/kategoria/$id', params: { id } }} />
        <SectionHeader>
          <SectionHeaderContent>
            <SectionHeaderTitle render={<h1 />}>Ulubione z kategorii</SectionHeaderTitle>
            <SectionHeaderDescription>
              <OralCategoryTitle categoryId={id} />
            </SectionHeaderDescription>
          </SectionHeaderContent>
        </SectionHeader>
      </div>
      <OralFavoriteQuestionList categoryId={id} />
    </section>
  )
}
