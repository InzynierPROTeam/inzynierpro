import { Card, CardHeader, CardTitle } from '@inzpro/ui/components/card'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { BackLink } from '~platform/components/BackLink'

import { OralFavoritesTileContent } from './OralFavoritesTileContent'

export const OralFavoritesSessionSection = () => (
  <section className="app-layout-section @container gap-8">
    <div className="flex flex-col gap-3">
      <BackLink fallback={{ to: '/ustny' }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>Ulubione pytania ustne</SectionHeaderTitle>
          <SectionHeaderDescription>
            Pytania ustne oznaczone gwiazdką na tej ścieżce. Ucz się ich w sesji albo przejrzyj je
            na liście.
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
        <OralFavoritesTileContent />
      </Card>
    </div>
  </section>
)
