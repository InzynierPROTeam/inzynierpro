import { Card, CardHeader, CardTitle } from '@inzpro/ui/components/card'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { Repeat } from 'lucide-react'
import { OralReviewTileContent } from '~platform/features/oralReviews/components/OralReviewTileContent'

export const OralReviewTile = () => (
  <Card
    role="region"
    aria-label="Powtórka ustna"
    size="sm"
    background="background-soft"
    className="@3xl:flex-1"
  >
    <CardHeader className="flex items-center gap-3">
      <IconWrapper size="sm">
        <Repeat />
      </IconWrapper>
      <CardTitle>
        <h3>Powtórka ustna</h3>
      </CardTitle>
    </CardHeader>
    <OralReviewTileContent />
  </Card>
)
