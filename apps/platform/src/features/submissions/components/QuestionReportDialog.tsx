import type { QuestionReportTarget } from '@inzpro/api-contracts/modules/submissions/requests'
import type { Uuid } from '@inzpro/domain/common/id'
import type { QuestionReportLocation } from '@inzpro/domain/modules/submissions/question-report'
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

import { QuestionReportForm } from './QuestionReportForm'

type QuestionReportDialogProps = {
  trigger: React.ReactElement
  target: QuestionReportTarget
  location: QuestionReportLocation
  locationId: Uuid | null
}

export const QuestionReportDialog: React.FC<QuestionReportDialogProps> = ({
  trigger,
  ...props
}) => {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <Dialog
      open={isOpen}
      onOpenChange={setIsOpen}
    >
      <DialogTrigger render={trigger} />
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
