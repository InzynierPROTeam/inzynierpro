import { Card, CardHeader, CardTitle } from '@inzpro/ui/components/card'
import { NextStepTileContent } from '~platform/features/processGuide/components/NextStepTileContent'

export const NextStepTile = () => (
  <Card
    role="region"
    aria-label="Następny krok"
  >
    <CardHeader>
      <CardTitle>
        <h2>Następny krok</h2>
      </CardTitle>
    </CardHeader>
    <NextStepTileContent />
  </Card>
)
