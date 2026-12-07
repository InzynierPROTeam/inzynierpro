import { Card, CardHeader, CardTitle } from '@inzpro/ui/components/card'
import { NotebookPen, Repeat, Star } from 'lucide-react'
import { SectionCardHeader } from '~platform/components/SectionCardHeader'
import { FavoritesLinkTileContent } from '~platform/features/favorites/components/FavoritesLinkTileContent'
import { LatestSessionContent } from '~platform/features/learningSession/components/LatestSessionContent'
import { MockExamTileContent } from '~platform/features/mockExam/components/MockExamTileContent'
import { QuestionNotesLinkTileContent } from '~platform/features/questionNotes/components/QuestionNotesLinkTileContent'
import { ReviewTileContent } from '~platform/features/reviews/components/ReviewTileContent'

export const LatestSessionSection = () => (
  <section
    aria-label="Kontynuuj naukę"
    className="app-layout-section @container"
  >
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-5 gap-6">
        <Card className="col-span-3 @max-3xl:col-span-full">
          <CardHeader>
            <CardTitle>
              <h2>Kontynuuj naukę</h2>
            </CardTitle>
          </CardHeader>
          <LatestSessionContent />
        </Card>
        <Card
          role="region"
          aria-label="Egzamin próbny"
          background="gradient-brand-blue-light"
          className="col-span-2 @max-3xl:col-span-full"
        >
          <SectionCardHeader title="Egzamin próbny" />
          <MockExamTileContent />
        </Card>
      </div>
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
          <ReviewTileContent />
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
          <FavoritesLinkTileContent />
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
          <QuestionNotesLinkTileContent />
        </Card>
      </div>
    </div>
  </section>
)
