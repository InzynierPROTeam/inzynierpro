import { Card, CardHeader, CardTitle } from '@inzpro/ui/components/card'
import { NotebookPen, Repeat, Star } from 'lucide-react'
import { SectionCardHeader } from '~platform/components/SectionCardHeader'
import { OralFavoritesLinkTileContent } from '~platform/features/oralFavorites/components/OralFavoritesLinkTileContent'
import { OralQuestionNotesLinkTileContent } from '~platform/features/oralQuestionNotes/components/OralQuestionNotesLinkTileContent'
import { OralReviewTileContent } from '~platform/features/oralReviews/components/OralReviewTileContent'
import { LatestOralSessionContent } from '~platform/features/oralSession/components/LatestOralSessionContent'

export const LatestOralSessionSection = () => (
  <section
    aria-label="Kontynuuj naukę"
    className="app-layout-section @container"
  >
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Kontynuuj naukę</h2>
          </CardTitle>
        </CardHeader>
        <LatestOralSessionContent />
      </Card>
      <div className="grid grid-cols-12 gap-6">
        <Card
          role="region"
          aria-label="Powtórka"
          size="sm"
          background="background-soft"
          className="col-span-4 @max-2xl:col-span-full"
        >
          <SectionCardHeader
            icon={<Repeat />}
            title="Powtórka"
          />
          <OralReviewTileContent />
        </Card>
        <Card
          role="region"
          aria-label="Ulubione pytania"
          size="sm"
          background="background-soft"
          className="col-span-4 @max-2xl:col-span-full"
        >
          <SectionCardHeader
            icon={<Star />}
            title="Ulubione pytania"
          />
          <OralFavoritesLinkTileContent />
        </Card>
        <Card
          role="region"
          aria-label="Notatki"
          size="sm"
          background="background-soft"
          className="col-span-4 @max-2xl:col-span-full"
        >
          <SectionCardHeader
            icon={<NotebookPen />}
            title="Notatki"
          />
          <OralQuestionNotesLinkTileContent />
        </Card>
      </div>
    </div>
  </section>
)
