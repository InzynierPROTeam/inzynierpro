import { Card } from '@inzpro/ui/components/card'
import { NotebookPen, Repeat, Star } from 'lucide-react'
import { BackLink } from '~platform/components/BackLink'
import { SectionCardHeader } from '~platform/components/SectionCardHeader'
import { OralFavoritesLinkTileContent } from '~platform/features/oralFavorites/components/OralFavoritesLinkTileContent'
import { OralQuestionNotesLinkTileContent } from '~platform/features/oralQuestionNotes/components/OralQuestionNotesLinkTileContent'
import { OralReviewTileContent } from '~platform/features/oralReviews/components/OralReviewTileContent'
import { OralCategorySessionContent } from '~platform/features/oralSession/components/OralCategorySessionContent'

import { oralCategoryRouteApi } from '../utils'
import { OralCategorySummaryContent } from './OralCategorySummaryContent'

export const OralCategorySummarySection = () => {
  const { id } = oralCategoryRouteApi.useParams()

  return (
    <section className="app-layout-section @container gap-8">
      <BackLink fallback={{ to: '/ustny' }} />
      <div className="flex flex-col gap-6">
        <div className="grid grid-cols-5 gap-6">
          <Card className="@container col-span-3 @max-3xl:col-span-full">
            <OralCategorySummaryContent />
          </Card>
          <Card
            role="region"
            aria-label="Sesja nauki"
            background="gradient-brand-blue-light"
            className="col-span-2 @max-3xl:col-span-full"
          >
            <SectionCardHeader title="Sesja nauki" />
            <OralCategorySessionContent categoryId={id} />
          </Card>
        </div>
        <div className="grid grid-cols-12 gap-6">
          <Card
            role="region"
            aria-label="Powtórka z kategorii"
            size="sm"
            background="background-soft"
            className="col-span-4 @max-2xl:col-span-full"
          >
            <SectionCardHeader
              icon={<Repeat />}
              title="Powtórka z kategorii"
            />
            <OralReviewTileContent categoryId={id} />
          </Card>
          <Card
            role="region"
            aria-label="Ulubione z kategorii"
            size="sm"
            background="background-soft"
            className="col-span-4 @max-2xl:col-span-full"
          >
            <SectionCardHeader
              icon={<Star />}
              title="Ulubione z kategorii"
            />
            <OralFavoritesLinkTileContent categoryId={id} />
          </Card>
          <Card
            role="region"
            aria-label="Notatki z kategorii"
            size="sm"
            background="background-soft"
            className="col-span-4 @max-2xl:col-span-full"
          >
            <SectionCardHeader
              icon={<NotebookPen />}
              title="Notatki z kategorii"
            />
            <OralQuestionNotesLinkTileContent categoryId={id} />
          </Card>
        </div>
      </div>
    </section>
  )
}
