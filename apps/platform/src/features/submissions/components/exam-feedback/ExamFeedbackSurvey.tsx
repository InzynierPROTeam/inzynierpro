import type { ExamFeedback } from '@inzpro/api-contracts/modules/submissions/responses'
import {
  maxExamFeedbackRating,
  maxNpsScore,
  minExamFeedbackRating,
  minNpsScore,
} from '@inzpro/domain/modules/submissions/exam-feedback'
import { Button } from '@inzpro/ui/components/button'
import { Link } from '@tanstack/react-router'
import type React from 'react'

import { useExamFeedbackForm } from '../../hooks/useExamFeedbackForm'
import { examFeedbackRouteApi } from '../../utils'
import { examFeedbackQuestionStepCount, examFeedbackSummaryStep } from '../../validation'
import { DeclaredExamResultField } from './DeclaredExamResultField'
import { ExamFeedbackOpinionFields } from './ExamFeedbackOpinionFields'
import { ExamFeedbackScaleField } from './ExamFeedbackScaleField'
import { RecalledQuestionsFromFeedbackDialog } from './RecalledQuestionsFromFeedbackDialog'

type ExamFeedbackSurveyProps = {
  feedback: ExamFeedback
}

export const ExamFeedbackSurvey: React.FC<ExamFeedbackSurveyProps> = ({ feedback }) => {
  const { krok: step = 1 } = examFeedbackRouteApi.useSearch()
  const navigate = examFeedbackRouteApi.useNavigate()
  const { form, saveAnswers } = useExamFeedbackForm(feedback)

  const goToStep = (next: number) => {
    saveAnswers()
    void navigate({ search: { egzamin: feedback.examPart, krok: next } })
  }

  const submitStep = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    goToStep(step + 1)
  }

  if (step === examFeedbackSummaryStep) {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h2 className="text-base font-semibold">Dziękujemy za odpowiedzi!</h2>
          <p className="text-muted-foreground text-sm">
            Odpowiedzi są zapisane. Do ankiety możesz wrócić w każdej chwili, na przykład gdy
            poznasz wynik. Jeśli pamiętasz pytania z egzaminu, podziel się nimi teraz.
          </p>
        </div>
        <div className="flex flex-wrap justify-between gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => goToStep(examFeedbackQuestionStepCount)}
          >
            Wstecz
          </Button>
          <div className="flex flex-wrap gap-2">
            <Button
              nativeButton={false}
              variant="outline"
              render={<Link to="/start" />}
            >
              Wróć na Start
            </Button>
            <RecalledQuestionsFromFeedbackDialog examPart={feedback.examPart} />
          </div>
        </div>
      </div>
    )
  }

  return (
    <form
      className="flex flex-col gap-6"
      noValidate
      onSubmit={submitStep}
    >
      <p className="text-muted-foreground text-xs tracking-wider uppercase">
        Krok {step} z {examFeedbackQuestionStepCount}
      </p>
      {step === 1 && <DeclaredExamResultField form={form} />}
      {step === 2 && (
        <>
          <ExamFeedbackScaleField
            form={form}
            name="difficulty"
            legend="Jak trudny był egzamin?"
            min={minExamFeedbackRating}
            max={maxExamFeedbackRating}
            lowLabel="bardzo łatwy"
            highLabel="bardzo trudny"
          />
          <ExamFeedbackScaleField
            form={form}
            name="usefulness"
            legend="Jak bardzo pomogła Ci platforma?"
            min={minExamFeedbackRating}
            max={maxExamFeedbackRating}
            lowLabel="wcale"
            highLabel="bardzo"
          />
        </>
      )}
      {step === 3 && (
        <ExamFeedbackScaleField
          form={form}
          name="npsScore"
          legend="Jak bardzo prawdopodobne jest, że polecisz InżynierPRO znajomemu?"
          min={minNpsScore}
          max={maxNpsScore}
          lowLabel="na pewno nie"
          highLabel="na pewno tak"
        />
      )}
      {step === 4 && <ExamFeedbackOpinionFields form={form} />}
      <div className="flex justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          disabled={step === 1}
          onClick={() => goToStep(step - 1)}
        >
          Wstecz
        </Button>
        <Button type="submit">
          {step === examFeedbackQuestionStepCount ? 'Zakończ' : 'Dalej'}
        </Button>
      </div>
    </form>
  )
}
