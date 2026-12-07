import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@inzpro/ui/components/dialog'
import type React from 'react'
import { useState } from 'react'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { DistrictChamberChooser } from './DistrictChamberChooser'

type ChooseDistrictChamberDialogProps = { trigger: React.ReactElement }

export const ChooseDistrictChamberDialog: React.FC<ChooseDistrictChamberDialogProps> = ({
  trigger,
}) => {
  const { selectedPath } = onboardedRouteApi.useRouteContext()
  const [isOpen, setIsOpen] = useState(false)

  return (
    <Dialog
      open={isOpen}
      onOpenChange={setIsOpen}
    >
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Wybierz izbę okręgową</DialogTitle>
          <DialogDescription>
            Od tej izby zależą terminy składania wniosku i egzaminu na Twojej ścieżce.
          </DialogDescription>
        </DialogHeader>
        <DistrictChamberChooser
          path={selectedPath}
          onSaved={() => setIsOpen(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
