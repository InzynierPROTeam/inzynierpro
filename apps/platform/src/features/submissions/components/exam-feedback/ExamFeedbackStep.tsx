import { examFeedbackStepValues } from '@inzpro/domain/modules/submissions/exam-feedback'
import type React from 'react'
import { StepHeader } from '~platform/components/StepHeader'

type ExamFeedbackStepProps = {
  step: number
  titleId: string
  title: string
  description?: string
  onBack?: () => void
  onSubmit: () => void
  action: React.ReactElement
  children: React.ReactNode
}

export const ExamFeedbackStep: React.FC<ExamFeedbackStepProps> = ({
  step,
  titleId,
  title,
  description,
  onBack,
  onSubmit,
  action,
  children,
}) => {
  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSubmit()
  }

  return (
    <form
      className="flex flex-col gap-12"
      noValidate
      onSubmit={submit}
    >
      <StepHeader
        step={step}
        count={examFeedbackStepValues.length}
        onBack={onBack}
      />
      <ExamFeedbackStepTitle
        id={titleId}
        title={title}
        description={description}
      />
      {children}
      <div className="flex justify-center">{action}</div>
    </form>
  )
}

type ExamFeedbackStepTitleProps = {
  id: string
  title: string
  description?: string
}

export const ExamFeedbackStepTitle: React.FC<ExamFeedbackStepTitleProps> = ({
  id,
  title,
  description,
}) => (
  <div className="-mt-6 flex flex-col items-center gap-2 text-center text-balance">
    <h2
      id={id}
      className="text-2xl font-semibold max-sm:text-xl"
    >
      {title}
    </h2>
    {description !== undefined && <p className="text-muted-foreground text-sm">{description}</p>}
  </div>
)
