import type {
  OralQuizCheck,
  OralSessionQuiz,
} from '@inzpro/api-contracts/modules/oral-study/responses'
import {
  allowsSeveralOptions,
  OralKnowledgeCheckOptionId,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { Alert, AlertDescription, AlertTitle } from '@inzpro/ui/components/alert'
import {
  AnswerCheckboxOption,
  AnswerOption,
  AnswerOptionIndicator,
  AnswerOptionText,
  type AnswerOptionTone,
  answerOptionTones,
} from '@inzpro/ui/components/answer-option'
import { Button } from '@inzpro/ui/components/button'
import { CheckboxGroup } from '@inzpro/ui/components/checkbox-group'
import { Field, FieldError, FieldTitle } from '@inzpro/ui/components/field'
import { RadioGroup } from '@inzpro/ui/components/radio-group'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Match, Schema } from 'effect'
import { CheckIcon, Info, LoaderCircle, XIcon } from 'lucide-react'
import type React from 'react'
import {
  SessionAnswerExplanation,
  SessionAnswerExplanationContent,
} from '~platform/features/learningSession/components/SessionAnswerExplanation'
import { EarnedBricksStatus } from '~platform/features/learningXp/components/EarnedBricksStatus'
import { useLaunchBricks } from '~platform/features/learningXp/hooks/useLaunchBricks'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { useAnswerOralQuizCheckMutation } from '../hooks/useAnswerOralQuizCheckMutation'

const selectionSchema = Schema.Struct({
  optionIds: Schema.Array(OralKnowledgeCheckOptionId).check(
    Schema.isMinLength(1, { message: 'Wybierz odpowiedź.' }),
  ),
})

type SelectionSchema = typeof selectionSchema.Encoded

const optionTone = (
  optionId: OralKnowledgeCheckOptionId,
  check: OralQuizCheck,
): AnswerOptionTone => {
  if (check.result === null) {
    return 'neutral'
  }

  const isSelected = check.result.selectedOptionIds.includes(optionId)

  if (check.result.correctOptionIds.includes(optionId)) {
    return isSelected || !allowsSeveralOptions(check.format) ? 'correct' : 'missed'
  }

  return isSelected ? 'incorrect' : 'neutral'
}

const optionLetter = (index: number) => String.fromCharCode('A'.charCodeAt(0) + index)

type OralQuizCheckFormProps = {
  quiz: Pick<OralSessionQuiz, 'id' | 'sessionId'>
  check: OralQuizCheck
}

export const OralQuizCheckForm: React.FC<OralQuizCheckFormProps> = ({ quiz, check }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const answer = useAnswerOralQuizCheckMutation(user.id)
  const bricks = useLaunchBricks(user.id)

  const params = {
    qualificationPathId: selectedPath.id,
    sessionId: quiz.sessionId,
    position: check.position,
  }

  const defaultSelection: SelectionSchema = { optionIds: check.result?.selectedOptionIds ?? [] }

  const form = useForm({
    defaultValues: defaultSelection,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(selectionSchema) },
    onSubmit: ({ value }) =>
      answer.mutate(
        {
          params,
          payload: { optionIds: value.optionIds.map(id => OralKnowledgeCheckOptionId.make(id)) },
        },
        { onSuccess: bricks.launch },
      ),
  })

  const isChecked = check.result !== null
  const isRevoked = check.isWithdrawn && !isChecked
  const isLocked = isChecked || isRevoked
  const severalOptions = allowsSeveralOptions(check.format)
  const selectionLabelId = `oral-quiz-check-${check.position}-label`

  const submitSelection = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()
    bricks.captureSubmitter(event.nativeEvent)

    void form.handleSubmit()
  }

  const options = check.options.map((option, index) => {
    const tone = optionTone(option.id, check)

    return (
      <OralQuizOption
        key={option.id}
        severalOptions={severalOptions}
        value={option.id}
        tone={tone}
        indicator={Match.value(tone).pipe(
          Match.when(answerOptionTones.correct, () => <CheckIcon aria-hidden />),
          Match.when(answerOptionTones.incorrect, () => <XIcon aria-hidden />),
          Match.orElse(() => optionLetter(index)),
        )}
      >
        {option.text}
        {tone === answerOptionTones.missed && (
          <span className="text-muted-foreground block text-xs">Pominięta poprawna odpowiedź</span>
        )}
      </OralQuizOption>
    )
  })

  return (
    <form
      aria-label={`Pytanie ${check.position}`}
      className="flex flex-col gap-6"
      onSubmit={submitSelection}
      noValidate
    >
      <form.Field name="optionIds">
        {field => {
          const isInvalid = !field.state.meta.isValid

          return (
            <Field data-invalid={isInvalid}>
              <FieldTitle id={selectionLabelId}>
                {severalOptions ? 'Zaznacz wszystkie poprawne odpowiedzi' : 'Wybierz odpowiedź'}
              </FieldTitle>
              {severalOptions ? (
                <CheckboxGroup
                  aria-labelledby={selectionLabelId}
                  aria-invalid={isInvalid}
                  value={[...field.state.value]}
                  onValueChange={(value: Array<string>) => field.handleChange(value)}
                  disabled={isLocked}
                  className="@container flex flex-col gap-4"
                >
                  {options}
                </CheckboxGroup>
              ) : (
                <RadioGroup
                  aria-labelledby={selectionLabelId}
                  aria-invalid={isInvalid}
                  value={field.state.value[0] ?? ''}
                  onValueChange={(value: string) => field.handleChange([value])}
                  disabled={isLocked}
                  className="@container flex flex-col gap-4"
                >
                  {options}
                </RadioGroup>
              )}
              {isInvalid && <FieldError errors={field.state.meta.errors} />}
            </Field>
          )
        }}
      </form.Field>

      {answer.isSuccess && <EarnedBricksStatus amount={answer.data.awardedXp} />}
      {check.result !== null && (
        <SessionAnswerExplanation>
          <SessionAnswerExplanationContent explanation={check.result.explanation} />
        </SessionAnswerExplanation>
      )}

      {isRevoked && <QuizCheckWithdrawn />}
      {!isLocked && (
        <Button
          type="submit"
          disabled={answer.isPending}
        >
          {answer.isPending && <LoaderCircle className="animate-spin" />}
          Sprawdź
        </Button>
      )}
    </form>
  )
}

const QuizCheckWithdrawn = () => (
  <Alert>
    <Info />
    <AlertTitle>To pytanie zostało wycofane</AlertTitle>
    <AlertDescription>Nie można już na nie odpowiedzieć i nie liczy się do quizu.</AlertDescription>
  </Alert>
)

type OralQuizOptionProps = {
  severalOptions: boolean
  value: string
  tone: AnswerOptionTone
  indicator: React.ReactNode
  children: React.ReactNode
}

const OralQuizOption: React.FC<OralQuizOptionProps> = ({
  severalOptions,
  value,
  tone,
  indicator,
  children,
}) => {
  const content = (
    <>
      <AnswerOptionIndicator>{indicator}</AnswerOptionIndicator>
      <AnswerOptionText>{children}</AnswerOptionText>
    </>
  )

  return severalOptions ? (
    <AnswerCheckboxOption
      value={value}
      tone={tone}
    >
      {content}
    </AnswerCheckboxOption>
  ) : (
    <AnswerOption
      value={value}
      tone={tone}
    >
      {content}
    </AnswerOption>
  )
}
