import type {
  SessionAnswer,
  SessionQuestion,
} from '@inzpro/api-contracts/modules/written-study/responses'
import { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import { endedStudySession } from '@inzpro/domain/modules/learning/study-session'
import { sessionQueryOptions } from '@inzpro/queries/modules/written-study/queries'
import {
  AnswerOption,
  AnswerOptionIndicator,
  AnswerOptionText,
  type AnswerOptionTone,
  answerOptionTones,
} from '@inzpro/ui/components/answer-option'
import { Field, FieldError, FieldTitle } from '@inzpro/ui/components/field'
import { RadioGroup } from '@inzpro/ui/components/radio-group'
import { withAnswerLetters } from '@inzpro/utils/answer'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Match, Schema } from 'effect'
import { CheckIcon, XIcon } from 'lucide-react'
import type React from 'react'
import { cx } from 'tailwind-variants'
import { Reveal } from '~platform/components/Reveal'
import {
  sessionWithdrawalNotice,
  questionWithdrawn,
  remainingWithdrawn,
} from '~platform/features/learningSession/utils/session'
import { EarnedBricksStatus } from '~platform/features/learningXp/components/EarnedBricksStatus'
import { useLaunchBricks } from '~platform/features/learningXp/hooks/useLaunchBricks'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { useHydratedQueryData } from '~platform/hooks/useHydratedQueryData'
import { apiHttpClient } from '~platform/lib/api-client'

import { useSubmitSessionAnswer } from '../hooks/useSubmitSessionAnswer'
import { SessionAnswerActions } from './SessionAnswerActions'
import {
  SessionAnswerExplanation,
  SessionAnswerExplanationContent,
  SessionAnswerExplanationMore,
} from './SessionAnswerExplanation'
import { RemainingQuestionsWithdrawn, SessionQuestionWithdrawn } from './SessionQuestionWithdrawn'

const answerSchema = Schema.Struct({
  answerId: QuestionAnswerId.annotate({ message: 'Wybierz odpowiedź.' }),
})

type AnswerSchema = typeof answerSchema.Encoded

const noSelection: AnswerSchema = { answerId: '' }

const answerLabelId = 'session-answer-label'

const answerTone = (
  answer: SessionQuestion['answers'][number],
  submitted: SessionAnswer | null,
): AnswerOptionTone => {
  if (submitted === null) {
    return 'neutral'
  }

  if (answer.isCorrect) {
    return 'correct'
  }

  return answer.id === submitted.answerId ? 'incorrect' : 'neutral'
}

type SessionAnswerFormProps = { question: SessionQuestion }

export const SessionAnswerForm: React.FC<SessionAnswerFormProps> = ({ question }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const submission = useSubmitSessionAnswer(user.id)
  const bricks = useLaunchBricks(user.id)

  const params = {
    qualificationPathId: selectedPath.id,
    sessionId: question.sessionId,
    position: question.position,
  }

  const form = useForm({
    defaultValues: noSelection,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(answerSchema) },
    onSubmit: ({ value }) =>
      submission.mutate(
        {
          params,
          payload: {
            questionRevisionId: question.questionRevisionId,
            answerId: QuestionAnswerId.make(value.answerId),
          },
        },
        { onSuccess: bricks.launch },
      ),
  })

  const submitted = question.answer

  const session = useHydratedQueryData(
    sessionQueryOptions(apiHttpClient, user.id, {
      params: { qualificationPathId: selectedPath.id, sessionId: question.sessionId },
    }),
  )

  const isClosed =
    submitted !== null || question.isWithdrawn || session?.status === endedStudySession

  const submitAnswer = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()
    bricks.captureSubmitter(event.nativeEvent)

    void form.handleSubmit()
  }

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={submitAnswer}
      noValidate
    >
      <form.Field name="answerId">
        {field => {
          const isInvalid = !field.state.meta.isValid

          return (
            <Field data-invalid={isInvalid}>
              <FieldTitle id={answerLabelId}>Wybierz odpowiedź</FieldTitle>
              <RadioGroup
                aria-labelledby={answerLabelId}
                aria-invalid={isInvalid}
                value={submitted?.answerId ?? field.state.value}
                onValueChange={(value: string) => field.handleChange(value)}
                disabled={isClosed}
                className="@container flex flex-col gap-4"
              >
                {withAnswerLetters(question.answers).map(([answer, letter]) => {
                  const tone = answerTone(answer, submitted)

                  return (
                    <AnswerOption
                      key={answer.id}
                      value={answer.id}
                      tone={tone}
                    >
                      <AnswerOptionIndicator>
                        {Match.value(tone).pipe(
                          Match.when(answerOptionTones.correct, () => <CheckIcon aria-hidden />),
                          Match.when(answerOptionTones.incorrect, () => <XIcon aria-hidden />),
                          Match.orElse(() => letter),
                        )}
                      </AnswerOptionIndicator>
                      <AnswerOptionText>{answer.text}</AnswerOptionText>
                    </AnswerOption>
                  )
                })}
              </RadioGroup>
              {isInvalid && <FieldError errors={field.state.meta.errors} />}
            </Field>
          )
        }}
      </form.Field>

      {submission.isSuccess && <EarnedBricksStatus amount={submission.data.awardedXp} />}
      {submitted !== null && (
        <Reveal className={cx(submission.isIdle && 'transition-none')}>
          <SessionAnswerExplanation>
            <SessionAnswerExplanationContent explanation={question.explanation} />
            <SessionAnswerExplanationMore references={question.references} />
          </SessionAnswerExplanation>
        </Reveal>
      )}

      {Match.value(sessionWithdrawalNotice(question, session)).pipe(
        Match.when(questionWithdrawn, () => <SessionQuestionWithdrawn />),
        Match.when(remainingWithdrawn, () => <RemainingQuestionsWithdrawn />),
        Match.orElse(() => null),
      )}

      <SessionAnswerActions
        question={question}
        isClosed={isClosed}
        isSubmitting={submission.isPending}
      />
    </form>
  )
}
