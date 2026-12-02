import type { QuestionReportTarget } from '@inzpro/api-contracts/modules/submissions/requests'
import type { Uuid } from '@inzpro/domain/common/id'
import type { QuestionReportLocation } from '@inzpro/domain/modules/submissions/question-report'
import { Button } from '@inzpro/ui/components/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@inzpro/ui/components/dialog'
import { Flag } from 'lucide-react'
import type React from 'react'
import { useState } from 'react'

import { QuestionReportForm } from './QuestionReportForm'

type QuestionReportDialogProps = {
  target: QuestionReportTarget
  location: QuestionReportLocation
  locationId: Uuid | null
}

export const QuestionReportDialog: React.FC<QuestionReportDialogProps> = props => {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <Dialog
      open={isOpen}
      onOpenChange={setIsOpen}
    >
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            size="sm"
          />
        }
      >
        <Flag />
        Zgłoś błąd
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Zgłoś błąd w pytaniu</DialogTitle>
          <DialogDescription>
            Wersję pytania, ścieżkę i miejsce zgłoszenia dołączymy automatycznie.
          </DialogDescription>
        </DialogHeader>
        <QuestionReportForm
          {...props}
          onDone={() => setIsOpen(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
