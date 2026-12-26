import { Card, CardContent, CardHeader, CardTitle } from '@inzpro/ui/components/card'

type CatalogueCardProps = { title: string; children: React.ReactNode }

export const CatalogueCard = ({ title, children }: CatalogueCardProps) => (
  <Card>
    <CardHeader>
      <CardTitle>
        <h2>{title}</h2>
      </CardTitle>
    </CardHeader>
    <CardContent className="flex flex-col divide-y">{children}</CardContent>
  </Card>
)
