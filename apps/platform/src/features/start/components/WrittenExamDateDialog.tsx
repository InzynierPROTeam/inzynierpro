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

import { WrittenExamDateForm } from './WrittenExamDateForm'

type WrittenExamDateDialogProps = { trigger: React.ReactElement }

export const WrittenExamDateDialog = ({ trigger }: WrittenExamDateDialogProps) => {
  const {
    selectedPath: { goal },
  } = onboardedRouteApi.useRouteContext()

  const [open, setOpen] = useState(false)

  const closeDialog = () => setOpen(false)

  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
    >
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Zmień datę egzaminu pisemnego</DialogTitle>
          <DialogDescription>
            Wybierz inną sesję, a plan nauki dopasuje się do jej terminu.
            {goal.oralExamDate !== null &&
              ' Po zmianie sesji ustaw ponownie swój termin egzaminu ustnego.'}
          </DialogDescription>
        </DialogHeader>
        {open && (
          <WrittenExamDateForm
            key={goal.version}
            onSaved={closeDialog}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
