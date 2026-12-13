import type { ExamFeedbackAnswers } from '@inzpro/api-contracts/modules/submissions/requests'
import type { ExamFeedback } from '@inzpro/api-contracts/modules/submissions/responses'
import {
  difficultyExamFeedbackStep,
  ExamDifficulty,
  type ExamFeedbackStep,
  examFeedbackStepValues,
  maxExamFeedbackRating,
  maxNpsScore,
  minExamFeedbackRating,
  minNpsScore,
  NpsScore,
  npsExamFeedbackStep,
  opinionExamFeedbackStep,
  PlatformUsefulness,
  resultExamFeedbackStep,
  usefulnessExamFeedbackStep,
} from '@inzpro/domain/modules/submissions/exam-feedback'
import { toast } from '@inzpro/ui/components/toast'
import { joinWithDivider } from '@inzpro/utils/string'
import { Schema } from 'effect'
import type React from 'react'
import { Steps } from '~platform/components/Steps'

import { useSaveExamFeedbackStep } from '../../hooks/useSaveExamFeedbackStep'
import {
  examFeedbackErrorMessage,
  examFeedbackRouteApi,
  examFeedbackStepNumber,
  examPartLabels,
} from '../../utils'
import { examFeedbackSummaryStep } from '../../validation'
import { ExamFeedbackOpinionStep } from './ExamFeedbackOpinionStep'
import { ExamFeedbackResultStep } from './ExamFeedbackResultStep'
import { ExamFeedbackScaleStep } from './ExamFeedbackScaleStep'
import { ExamFeedbackSummary } from './ExamFeedbackSummary'

const decodeDifficulty = Schema.decodeSync(Schema.NullOr(ExamDifficulty))
const decodeUsefulness = Schema.decodeSync(Schema.NullOr(PlatformUsefulness))
const decodeNpsScore = Schema.decodeSync(Schema.NullOr(NpsScore))

type ExamFeedbackSurveyProps = { feedback: ExamFeedback }

export const ExamFeedbackSurvey: React.FC<ExamFeedbackSurveyProps> = ({ feedback }) => {
  const { krok } = examFeedbackRouteApi.useSearch()
  const navigate = examFeedbackRouteApi.useNavigate()
  const saveStep = useSaveExamFeedbackStep(feedback)
  const step = krok ?? examFeedbackStepNumber(feedback.nextStep)

  const examName = joinWithDivider(
    [examPartLabels[feedback.examPart], feedback.examSession.name],
    ', ',
  )

  const goToStep = (next: number) =>
    void navigate({ search: { egzamin: feedback.examPart, krok: next } })

  const goBack = () => goToStep(step - 1)

  const confirm = (confirmed: ExamFeedbackStep) => (answers: Partial<ExamFeedbackAnswers>) =>
    saveStep(confirmed, answers).then(
      () => goToStep(examFeedbackStepNumber(confirmed) + 1),
      (error: Error) =>
        void toast({
          type: 'error',
          title: examFeedbackErrorMessage(
            error,
            'Nie udało się zapisać odpowiedzi. Spróbuj ponownie.',
          ),
        }),
    )

  const confirmDifficulty = (score: number | null) =>
    confirm(difficultyExamFeedbackStep)({ difficulty: decodeDifficulty(score) })

  const confirmUsefulness = (score: number | null) =>
    confirm(usefulnessExamFeedbackStep)({ usefulness: decodeUsefulness(score) })

  const confirmNpsScore = (score: number | null) =>
    confirm(npsExamFeedbackStep)({ npsScore: decodeNpsScore(score) })

  return (
    <div className="flex flex-col gap-12">
      <Steps
        label="Kroki ankiety"
        count={examFeedbackStepValues.length}
        current={step}
        onSelect={goToStep}
      />
      {step === examFeedbackStepNumber(resultExamFeedbackStep) && (
        <ExamFeedbackResultStep
          step={step}
          examName={examName}
          initialResult={feedback.answers.declaredResult}
          onNext={confirm(resultExamFeedbackStep)}
        />
      )}
      {step === examFeedbackStepNumber(difficultyExamFeedbackStep) && (
        <ExamFeedbackScaleStep
          key={step}
          step={step}
          title="Jak trudny był egzamin?"
          description={examName}
          initialScore={feedback.answers.difficulty}
          min={minExamFeedbackRating}
          max={maxExamFeedbackRating}
          lowLabel="Bardzo łatwy"
          highLabel="Bardzo trudny"
          onBack={goBack}
          onNext={confirmDifficulty}
        />
      )}
      {step === examFeedbackStepNumber(usefulnessExamFeedbackStep) && (
        <ExamFeedbackScaleStep
          key={step}
          step={step}
          title="Jak bardzo pomogła Ci platforma?"
          description="W przygotowaniach do tej części egzaminu."
          initialScore={feedback.answers.usefulness}
          min={minExamFeedbackRating}
          max={maxExamFeedbackRating}
          lowLabel="Wcale"
          highLabel="Bardzo"
          onBack={goBack}
          onNext={confirmUsefulness}
        />
      )}
      {step === examFeedbackStepNumber(npsExamFeedbackStep) && (
        <ExamFeedbackScaleStep
          key={step}
          step={step}
          title="Jak bardzo prawdopodobne jest, że polecisz InżynierPRO znajomemu?"
          initialScore={feedback.answers.npsScore}
          min={minNpsScore}
          max={maxNpsScore}
          lowLabel="Na pewno nie"
          highLabel="Na pewno tak"
          onBack={goBack}
          onNext={confirmNpsScore}
        />
      )}
      {step === examFeedbackStepNumber(opinionExamFeedbackStep) && (
        <ExamFeedbackOpinionStep
          step={step}
          initialAnswers={feedback.answers}
          onBack={goBack}
          onNext={confirm(opinionExamFeedbackStep)}
        />
      )}
      {step === examFeedbackSummaryStep && <ExamFeedbackSummary examPart={feedback.examPart} />}
    </div>
  )
}
