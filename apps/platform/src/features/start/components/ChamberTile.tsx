import { CardContent, CardDescription } from '@inzpro/ui/components/card'
import { Building2 } from 'lucide-react'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { StartLinkTile } from './StartLinkTile'

export const ChamberTile = () => {
  const {
    selectedPath: { districtChamber },
  } = onboardedRouteApi.useRouteContext()

  return (
    <StartLinkTile
      title="Moja izba"
      icon={<Building2 />}
      to="/moja-izba"
      className="@3xl:flex-1"
    >
      <CardContent className="flex flex-col gap-1">
        {districtChamber === null ? (
          <CardDescription>
            Wybierz izbę okręgową, aby zobaczyć jej dane kontaktowe.
          </CardDescription>
        ) : (
          <>
            <p className="line-clamp-2 text-lg font-semibold">{districtChamber.name}</p>
            <CardDescription className="text-xs">Izba okręgowa</CardDescription>
          </>
        )}
      </CardContent>
    </StartLinkTile>
  )
}
