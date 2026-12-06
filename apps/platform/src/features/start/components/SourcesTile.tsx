import { CardContent, CardDescription } from '@inzpro/ui/components/card'
import { Library } from 'lucide-react'

import { StartLinkTile } from './StartLinkTile'

export const SourcesTile = () => (
  <StartLinkTile
    title="Źródła"
    icon={<Library />}
    to="/zrodla"
    className="@3xl:flex-1"
  >
    <CardContent>
      <CardDescription>
        Przepisy i dokumenty, na których opierają się pytania egzaminacyjne.
      </CardDescription>
    </CardContent>
  </StartLinkTile>
)
