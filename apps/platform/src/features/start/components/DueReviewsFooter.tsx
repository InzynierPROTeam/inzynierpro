import { Button } from '@inzpro/ui/components/button'
import { CardDescription, CardFooter } from '@inzpro/ui/components/card'
import type React from 'react'

type DueReviewsFooterProps = { count: number; link: React.ReactElement }

export const DueReviewsFooter: React.FC<DueReviewsFooterProps> = ({ count, link }) => (
  <CardFooter className="flex-wrap justify-between gap-3 border-t">
    <CardDescription>Powtórki do zrobienia poza planem: {count}</CardDescription>
    <Button
      variant="outline"
      size="sm"
      nativeButton={false}
      render={link}
    >
      Zrób powtórki
    </Button>
  </CardFooter>
)
