import { Card, CardHeader, CardTitle } from '@inzpro/ui/components/card'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { BackLink } from '~platform/components/BackLink'
import { FavoritesTileContent } from '~platform/features/favorites/components/FavoritesTileContent'

import { categoryFavoritesRouteApi } from '../utils'
import { CategoryTitle } from './CategoryTitle'

export const CategoryFavoritesSessionSection = () => {
  const { id } = categoryFavoritesRouteApi.useParams()

  return (
    <section className="app-layout-section @container gap-8">
      <div className="flex flex-col gap-3">
        <BackLink fallback={{ to: '/nauka/kategoria/$id', params: { id } }} />
        <SectionHeader>
          <SectionHeaderContent>
            <SectionHeaderTitle render={<h1 />}>Ulubione z kategorii</SectionHeaderTitle>
            <SectionHeaderDescription>
              <CategoryTitle categoryId={id} />
            </SectionHeaderDescription>
          </SectionHeaderContent>
        </SectionHeader>
      </div>
      <div className="grid grid-cols-12 gap-8">
        <Card
          role="region"
          aria-label="Sesja ulubionych"
          className="col-span-4 @max-3xl:col-span-full"
        >
          <CardHeader>
            <CardTitle>
              <h2>Sesja ulubionych</h2>
            </CardTitle>
          </CardHeader>
          <FavoritesTileContent documentId={id} />
        </Card>
      </div>
    </section>
  )
}
