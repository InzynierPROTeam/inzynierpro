import { Alert, AlertAction, AlertDescription, AlertTitle } from '@inzpro/ui/components/alert'
import { Button } from '@inzpro/ui/components/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@inzpro/ui/components/dialog'
import { MapPinned } from 'lucide-react'
import { useState } from 'react'
import { SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { DistrictChamberChooser } from '~platform/features/chambers/components/DistrictChamberChooser'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

export const DistrictChamberBanner = () => {
  const { selectedPath } = onboardedRouteApi.useRouteContext()
  const [isChooserOpen, setIsChooserOpen] = useState(false)

  return (
    <Alert>
      <MapPinned />
      <AlertTitle>Wybierz izbę, aby zobaczyć lokalne terminy</AlertTitle>
      <AlertDescription>
        Pokazujemy terminy wspólne. Izby okręgowe publikują własne terminy, np. przyjmowania
        wniosków.
      </AlertDescription>
      <AlertAction>
        <Button
          size="sm"
          onClick={() => setIsChooserOpen(true)}
        >
          Wybierz izbę
        </Button>
      </AlertAction>
      <Dialog
        open={isChooserOpen}
        onOpenChange={setIsChooserOpen}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Wybierz izbę okręgową</DialogTitle>
            <DialogDescription>
              Pokażemy terminy izby, w której składasz wniosek i zdajesz egzamin.
            </DialogDescription>
          </DialogHeader>
          <SuspenseQueryWrapper>
            <DistrictChamberChooser
              path={selectedPath}
              onSaved={() => setIsChooserOpen(false)}
            />
          </SuspenseQueryWrapper>
        </DialogContent>
      </Dialog>
    </Alert>
  )
}
