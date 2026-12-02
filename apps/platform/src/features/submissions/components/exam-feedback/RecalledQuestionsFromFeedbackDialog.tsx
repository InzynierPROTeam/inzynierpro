import type { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import { Button } from '@inzpro/ui/components/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@inzpro/ui/components/dialog'
import { MessageSquarePlus } from 'lucide-react'
import type React from 'react'
import { useState } from 'react'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { RecalledQuestionSetForm } from '../recalled-question-set/RecalledQuestionSetForm'

type RecalledQuestionsFromFeedbackDialogProps = {
  examPart: ExamPart
}

export const RecalledQuestionsFromFeedbackDialog: React.FC<
  RecalledQuestionsFromFeedbackDialogProps
> = ({ examPart }) => {
  const { selectedPath } = onboardedRouteApi.useRouteContext()
  const [isOpen, setIsOpen] = useState(false)

  return (
    <Dialog
      open={isOpen}
      onOpenChange={setIsOpen}
    >
      <DialogTrigger render={<Button />}>
        <MessageSquarePlus />
        Dodaj zapamiętane pytania
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Pytania z Twojego egzaminu</DialogTitle>
          <DialogDescription>
            Zapisz pytania, które pamiętasz. Dane egzaminu uzupełniliśmy z ankiety.
          </DialogDescription>
        </DialogHeader>
        <RecalledQuestionSetForm
          paths={[selectedPath]}
          initialPath={selectedPath}
          initialExamPart={examPart}
          onDone={() => setIsOpen(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
