import { CardContent, CardDescription } from '@inzpro/ui/components/card'
import { NotebookPen } from 'lucide-react'

import { StartLinkTile } from './StartLinkTile'

export const MockExamTile = () => (
  <StartLinkTile
    title="Egzamin próbny"
    icon={<NotebookPen />}
    to="/pisemny/egzamin"
  >
    <CardContent>
      <CardDescription>Rozwiąż próbny egzamin i zobacz historię podejść.</CardDescription>
    </CardContent>
  </StartLinkTile>
)
