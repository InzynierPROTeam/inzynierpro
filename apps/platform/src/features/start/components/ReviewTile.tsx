import { Card, CardHeader, CardTitle } from '@inzpro/ui/components/card'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { Repeat } from 'lucide-react'
import { ReviewTileContent } from '~platform/features/reviews/components/ReviewTileContent'

export const ReviewTile = () => {
  return (
    <Card
      role="region"
      aria-label="Powtórka pisemna"
      size="sm"
      background="background-soft"
      className="lg:@2xl:**:data-[slot=button]:text-xs lg:@2xl:**:data-[slot=button]:whitespace-normal"
    >
      <CardHeader className="flex items-center gap-3">
        <IconWrapper size="sm">
          <Repeat />
        </IconWrapper>
        <CardTitle>
          <h3>Powtórka pisemna</h3>
        </CardTitle>
      </CardHeader>
      <ReviewTileContent />
    </Card>
  )
}
