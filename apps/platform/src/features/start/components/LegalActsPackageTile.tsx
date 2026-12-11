import { CardContent, CardDescription } from '@inzpro/ui/components/card'
import { FileDown } from 'lucide-react'

import { StartLinkTile } from './StartLinkTile'

export const LegalActsPackageTile = () => (
  <StartLinkTile
    title="Pobierz ujednolicone akty prawne"
    icon={<FileDown />}
    background="gradient-brand"
    to="/zrodla/pakiet"
    className="@3xl:flex-1"
  >
    <CardContent>
      <CardDescription className="text-current/80">
        Zbierz przepisy ze swojej ścieżki w jednym pliku PDF.
      </CardDescription>
    </CardContent>
  </StartLinkTile>
)
