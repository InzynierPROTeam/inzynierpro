import { Card, CardHeader, CardTitle } from '@inzpro/ui/components/card'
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
    <div className="grid grid-cols-12 gap-8 @max-sm:gap-4">
      <Card className="col-span-6 @max-3xl:col-span-full">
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
        className="col-span-6 @max-3xl:col-span-full"
      >
        <CardHeader>
          <CardTitle>
            <h2>Egzamin próbny</h2>
          </CardTitle>
        </CardHeader>
        <MockExamTileContent />
      </Card>
      <Card
        role="region"
        aria-label="Powtórka"
        size="sm"
        background="background-soft"
        className="col-span-4 @max-3xl:col-span-full"
      >
        <CardHeader>
          <CardTitle>
            <h2>Powtórka</h2>
          </CardTitle>
        </CardHeader>
        <ReviewTileContent />
      </Card>
      <Card
        role="region"
        aria-label="Ulubione pytania"
        size="sm"
        background="background-soft"
        className="col-span-4 @max-3xl:col-span-full"
      >
        <CardHeader>
          <CardTitle>
            <h2>Ulubione pytania</h2>
          </CardTitle>
        </CardHeader>
        <FavoritesLinkTileContent />
      </Card>
      <Card
        role="region"
        aria-label="Notatki"
        size="sm"
        background="background-soft"
        className="col-span-4 @max-3xl:col-span-full"
      >
        <CardHeader>
          <CardTitle>
            <h2>Notatki</h2>
          </CardTitle>
        </CardHeader>
        <QuestionNotesLinkTileContent />
      </Card>
    </div>
  </section>
)
