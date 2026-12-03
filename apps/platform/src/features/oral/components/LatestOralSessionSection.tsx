import { Card, CardHeader, CardTitle } from '@inzpro/ui/components/card'
import { OralFavoritesLinkTileContent } from '~platform/features/oralFavorites/components/OralFavoritesLinkTileContent'
import { OralQuestionNotesLinkTileContent } from '~platform/features/oralQuestionNotes/components/OralQuestionNotesLinkTileContent'
import { LatestOralSessionContent } from '~platform/features/oralSession/components/LatestOralSessionContent'

export const LatestOralSessionSection = () => (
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
        <LatestOralSessionContent />
      </Card>
      <Card
        role="region"
        aria-label="Ulubione pytania ustne"
        className="col-span-4 @max-3xl:col-span-full"
      >
        <CardHeader>
          <CardTitle>
            <h2>Ulubione pytania ustne</h2>
          </CardTitle>
        </CardHeader>
        <OralFavoritesLinkTileContent />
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
        <OralQuestionNotesLinkTileContent />
      </Card>
    </div>
  </section>
)
