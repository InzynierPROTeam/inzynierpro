import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@inzpro/ui/components/dialog'
import type React from 'react'

import { AppReportForm } from './AppReportForm'

type AppReportDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export const AppReportDialog: React.FC<AppReportDialogProps> = ({ open, onOpenChange }) => (
  <Dialog
    open={open}
    onOpenChange={onOpenChange}
  >
    <DialogContent className="max-h-[85vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>Zgłoś problem lub pomysł</DialogTitle>
        <DialogDescription>
          Napisz, co nie działa albo co możemy ulepszyć. Adres tej strony i wersję aplikacji
          dołączymy automatycznie.
        </DialogDescription>
      </DialogHeader>
      <AppReportForm onDone={() => onOpenChange(false)} />
    </DialogContent>
  </Dialog>
)
