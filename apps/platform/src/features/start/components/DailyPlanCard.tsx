import { Card, CardHeader, CardTitle } from '@inzpro/ui/components/card'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import type React from 'react'

type DailyPlanCardProps = {
  titleId: string
  title: string
  header: React.ReactNode
  children: React.ReactNode
}

export const DailyPlanCard: React.FC<DailyPlanCardProps> = ({
  titleId,
  title,
  header,
  children,
}) => (
  <Card
    role="region"
    aria-labelledby={titleId}
    className="@container"
  >
    <CardHeader>
      <CardTitle className="font-semibold">
        <h2 id={titleId}>{title}</h2>
      </CardTitle>
      {header}
    </CardHeader>
    {children}
  </Card>
)

export const DailyPlanHeaderSkeleton = () => (
  <TextSkeleton
    size="sm"
    className="w-72 max-w-full"
  />
)
