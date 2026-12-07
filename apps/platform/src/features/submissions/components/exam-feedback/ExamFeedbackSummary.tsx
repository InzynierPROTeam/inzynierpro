import type { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import { Button } from '@inzpro/ui/components/button'
import { Link } from '@tanstack/react-router'
import { MessageSquarePlus } from 'lucide-react'
import type React from 'react'

import { ExamFeedbackStepTitle } from './ExamFeedbackStep'

type ExamFeedbackSummaryProps = { examPart: ExamPart }

export const ExamFeedbackSummary: React.FC<ExamFeedbackSummaryProps> = ({ examPart }) => (
  <div className="flex flex-col gap-12 pt-6">
    <ExamFeedbackStepTitle
      id="exam-feedback-summary"
      title="Dziękujemy za odpowiedzi!"
      description="Odpowiedzi są zapisane. Jeśli pamiętasz pytania z egzaminu, podziel się nimi teraz, póki są świeże."
    />
    <div className="flex justify-center">
      <Button
        nativeButton={false}
        className="w-full max-w-xs"
        render={
          <Link
            to="/pytania-z-egzaminu"
            search={{ egzamin: examPart }}
          />
        }
      >
        <MessageSquarePlus />
        Dodaj zapamiętane pytania
      </Button>
    </div>
  </div>
)
