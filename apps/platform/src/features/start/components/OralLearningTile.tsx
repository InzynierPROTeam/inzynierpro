import { Card, CardHeader, CardTitle } from '@inzpro/ui/components/card'
import { LatestOralSessionContent } from '~platform/features/oralSession/components/LatestOralSessionContent'

export const OralLearningTile = () => (
  <Card
    role="region"
    aria-label="Nauka do egzaminu ustnego"
    className="col-span-2 @max-3xl:col-span-1"
  >
    <CardHeader>
      <CardTitle>
        <h3>Nauka do egzaminu ustnego</h3>
      </CardTitle>
    </CardHeader>
    <LatestOralSessionContent />
  </Card>
)
