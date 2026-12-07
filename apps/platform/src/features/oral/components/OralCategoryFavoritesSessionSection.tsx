import { Card, CardHeader, CardTitle } from '@inzpro/ui/components/card'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { BackLink } from '~platform/components/BackLink'
import { OralFavoritesTileContent } from '~platform/features/oralFavorites/components/OralFavoritesTileContent'

import { oralCategoryFavoritesRouteApi } from '../utils'
import { OralCategoryTitle } from './OralCategoryTitle'

export const OralCategoryFavoritesSessionSection = () => {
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
      <Card
        role="region"
        aria-label="Sesja ulubionych"
      >
        <CardHeader>
          <CardTitle>
            <h2>Sesja ulubionych</h2>
          </CardTitle>
        </CardHeader>
        <OralFavoritesTileContent categoryId={id} />
      </Card>
    </section>
  )
}
