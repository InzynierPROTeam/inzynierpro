import { Card, CardHeader, CardTitle } from '@inzpro/ui/components/card'
import { FavoritesLinkTileContent } from '~platform/features/favorites/components/FavoritesLinkTileContent'
import { LatestSessionContent } from '~platform/features/learningSession/components/LatestSessionContent'
import { QuestionNotesLinkTileContent } from '~platform/features/questionNotes/components/QuestionNotesLinkTileContent'

export const LatestSessionSection = () => {
  return (
    <section
      aria-label="Kontynuuj naukę"
      className="app-layout-section @container"
    >
      <div className="grid grid-cols-12 gap-8">
        <Card className="col-span-4 @max-3xl:col-span-full">
          <CardHeader>
            <CardTitle>
              <h2>Kontynuuj naukę</h2>
            </CardTitle>
          </CardHeader>
          <LatestSessionContent />
        </Card>
        <Card
          role="region"
          aria-label="Ulubione pytania"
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
}
