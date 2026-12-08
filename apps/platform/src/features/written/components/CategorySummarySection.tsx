import { Card } from '@inzpro/ui/components/card'
import { NotebookPen, Repeat, Star } from 'lucide-react'
import { BackLink } from '~platform/components/BackLink'
import { SectionCardHeader } from '~platform/components/SectionCardHeader'
import { FavoritesLinkTileContent } from '~platform/features/favorites/components/FavoritesLinkTileContent'
import { DocumentSessionContent } from '~platform/features/learningSession/components/DocumentSessionContent'
import { QuestionNotesLinkTileContent } from '~platform/features/questionNotes/components/QuestionNotesLinkTileContent'
import { ReviewTileContent } from '~platform/features/reviews/components/ReviewTileContent'

import { categoryRouteApi } from '../utils'
import { CategorySummaryContent } from './CategorySummaryContent'

export const CategorySummarySection = () => {
  const { id } = categoryRouteApi.useParams()

  return (
    <section className="app-layout-section @container gap-8">
      <BackLink fallback={{ to: '/pisemny' }} />
      <div className="flex flex-col gap-6">
        <div className="grid grid-cols-5 gap-6">
          <Card className="@container col-span-3 @max-3xl:col-span-full">
            <CategorySummaryContent />
          </Card>
          <Card
            role="region"
            aria-label="Sesja nauki"
            background="gradient-brand-blue-light"
            className="col-span-2 @max-3xl:col-span-full"
          >
            <SectionCardHeader title="Sesja nauki" />
            <DocumentSessionContent documentId={id} />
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
            <ReviewTileContent documentId={id} />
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
            <FavoritesLinkTileContent documentId={id} />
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
            <QuestionNotesLinkTileContent documentId={id} />
          </Card>
        </div>
      </div>
    </section>
  )
}
