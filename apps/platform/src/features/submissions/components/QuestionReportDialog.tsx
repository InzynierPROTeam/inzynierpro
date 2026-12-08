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

type QuestionReportFormProps = React.ComponentProps<typeof QuestionReportForm>

type QuestionReportDialogProps = Omit<QuestionReportFormProps, 'onDone'> & {
  trigger: React.ReactElement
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
      <QuestionReportDialogContent
        {...props}
        onDone={() => setIsOpen(false)}
      />
    </Dialog>
  )
}

type QuestionReportDialogContentProps = QuestionReportFormProps &
  Pick<React.ComponentProps<typeof DialogContent>, 'finalFocus'>

export const QuestionReportDialogContent: React.FC<QuestionReportDialogContentProps> = ({
  finalFocus,
  ...props
}) => (
  <DialogContent
    className="max-h-[85vh] overflow-y-auto"
    finalFocus={finalFocus}
  >
    <DialogHeader>
      <DialogTitle>Zgłoś błąd w pytaniu</DialogTitle>
      <DialogDescription>
        Wersję pytania, ścieżkę i miejsce zgłoszenia dołączymy automatycznie.
      </DialogDescription>
    </DialogHeader>
    <QuestionReportForm {...props} />
  </DialogContent>
)
