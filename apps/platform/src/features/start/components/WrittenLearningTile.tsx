import { Card, CardHeader, CardTitle } from '@inzpro/ui/components/card'
import { LatestSessionContent } from '~platform/features/learningSession/components/LatestSessionContent'

export const WrittenLearningTile = () => {
  return (
    <Card
      role="region"
      aria-label="Nauka do egzaminu pisemnego"
    >
      <CardHeader>
        <CardTitle>
          <h3>Nauka do egzaminu pisemnego</h3>
        </CardTitle>
      </CardHeader>
      <LatestSessionContent />
    </Card>
  )
}
