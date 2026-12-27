import type { ReportQuestionError } from '@inzpro/api-client/modules/submissions'
import type { QuestionReportTarget } from '@inzpro/api-contracts/modules/submissions/requests'
import type { Uuid } from '@inzpro/domain/common/id'
import {
  explanationErrorReport,
  languageErrorReport,
  otherReport,
  outdatedLegalBasisReport,
  QuestionReportComment,
  questionReportCommentMaxLength,
  QuestionReportKind,
  questionReportKindValues,
  type QuestionReportLocation,
  unclearContentReport,
  wrongAnswerReport,
  requiresQuestionReportComment,
} from '@inzpro/domain/modules/submissions/question-report'
import { ClientVersion } from '@inzpro/domain/modules/submissions/submission'
import { Button } from '@inzpro/ui/components/button'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@inzpro/ui/components/field'
import { RadioGroup } from '@inzpro/ui/components/radio-group'
import { Textarea } from '@inzpro/ui/components/textarea'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Predicate, Schema } from 'effect'
import {
  CircleQuestionMark,
  CircleX,
  Lightbulb,
  LoaderCircle,
  type LucideIcon,
  MessageCircleMore,
  Scale,
  SpellCheck,
} from 'lucide-react'
import type React from 'react'
import { RadioCard } from '~platform/components/RadioCard'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { env } from '~platform/lib/env'

import { useReportQuestionMutation } from '../hooks/useReportQuestionMutation'
import { questionReportKindLabels } from '../utils'

const questionReportSchema = Schema.Struct({
  kind: Schema.String.check(
    Schema.makeFilter(Schema.is(QuestionReportKind), { message: 'Wybierz rodzaj problemu.' }),
  ).pipe(Schema.decodeTo(QuestionReportKind)),
  comment: Schema.String.check(
    Schema.isMaxLength(questionReportCommentMaxLength, {
      message: `Komentarz może mieć maksymalnie ${questionReportCommentMaxLength} znaków.`,
    }),
  ),
}).check(
  Schema.makeFilter(values =>
    Schema.is(QuestionReportKind)(values.kind) &&
    requiresQuestionReportComment(values.kind) &&
    values.comment.trim().length === 0
      ? { path: ['comment'], issue: 'Opisz krótko, na czym polega problem.' }
      : undefined,
  ),
)

const reportErrorMessage = (error: ReportQuestionError | Error) => {
  if (Predicate.isTagged(error, 'QuestionAlreadyReported')) {
    return 'Ten problem z pytaniem został już przez Ciebie zgłoszony.'
  }

  if (Predicate.isTagged(error, 'QuestionReportTargetNotFound')) {
    return 'Tego pytania nie można już zgłosić. Odśwież stronę.'
  }

  return Predicate.isTagged(error, 'RateLimitExceeded')
    ? 'Wysłano dziś zbyt wiele zgłoszeń. Spróbuj ponownie jutro.'
    : 'Nie udało się wysłać zgłoszenia. Spróbuj ponownie.'
}

const questionReportKindIcons = {
  [wrongAnswerReport]: CircleX,
  [unclearContentReport]: CircleQuestionMark,
  [outdatedLegalBasisReport]: Scale,
  [explanationErrorReport]: Lightbulb,
  [languageErrorReport]: SpellCheck,
  [otherReport]: MessageCircleMore,
} satisfies Record<QuestionReportKind, LucideIcon>

const emptyValues: typeof questionReportSchema.Encoded = { kind: '', comment: '' }

const kindFieldId = 'question-report-kind'

type QuestionReportFormProps = {
  target: QuestionReportTarget
  location: QuestionReportLocation
  locationId: Uuid | null
  onDone: () => void
}

export const QuestionReportForm: React.FC<QuestionReportFormProps> = ({
  target,
  location,
  locationId,
  onDone,
}) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const mutation = useReportQuestionMutation(user.id)

  const form = useForm({
    defaultValues: emptyValues,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(questionReportSchema) },
    onSubmit: ({ value }) => {
      const { kind, comment } = Schema.decodeSync(questionReportSchema)(value)
      const trimmed = comment.trim()

      return toast
        .promise(
          mutation.mutateAsync({
            params: { qualificationPathId: selectedPath.id },
            payload: {
              target,
              kind,
              comment: trimmed.length === 0 ? null : QuestionReportComment.make(trimmed),
              location,
              locationId,
              clientVersion: ClientVersion.make(env.VITE_RELEASE_SHA),
            },
          }),
          {
            loading: { title: 'Wysyłanie zgłoszenia...' },
            success: () => ({
              title: 'Dziękujemy za zgłoszenie.',
              description: 'Jego status sprawdzisz w profilu, w „Moich zgłoszeniach”.',
            }),
            error: (error: ReportQuestionError | Error) => ({ title: reportErrorMessage(error) }),
          },
        )
        .then(onDone, () => undefined)
    },
  })

  const submitForm = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()

    void form.handleSubmit()
  }

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={submitForm}
      noValidate
    >
      <form.Field name="kind">
        {field => {
          const isInvalid = !field.state.meta.isValid

          return (
            <FieldSet data-invalid={isInvalid}>
              <FieldLegend
                id={kindFieldId}
                variant="label"
              >
                Rodzaj problemu
              </FieldLegend>
              <RadioGroup
                aria-labelledby={kindFieldId}
                aria-invalid={isInvalid}
                value={field.state.value}
                onValueChange={(value: string) => field.handleChange(value)}
                disabled={mutation.isPending}
                className="sm:grid-cols-2"
              >
                {questionReportKindValues.map(kind => (
                  <RadioCard
                    key={kind}
                    value={kind}
                    label={questionReportKindLabels[kind]}
                    icon={questionReportKindIcons[kind]}
                  />
                ))}
              </RadioGroup>
              {isInvalid && <FieldError errors={field.state.meta.errors} />}
            </FieldSet>
          )
        }}
      </form.Field>
      <form.Field name="comment">
        {field => {
          const isInvalid = !field.state.meta.isValid

          return (
            <Field data-invalid={isInvalid}>
              <FieldLabel htmlFor={field.name}>Komentarz</FieldLabel>
              <Textarea
                id={field.name}
                name={field.name}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={event => field.handleChange(event.target.value)}
                aria-invalid={isInvalid}
                placeholder="Co jest nie tak? Przy „Inny problem” komentarz jest wymagany."
                disabled={mutation.isPending}
                className="min-h-32"
              />
              <FieldDescription className="text-2xs text-right">
                {field.state.value.length}/{questionReportCommentMaxLength} znaków
              </FieldDescription>
              {isInvalid && <FieldError errors={field.state.meta.errors} />}
            </Field>
          )
        }}
      </form.Field>
      <Button
        type="submit"
        disabled={mutation.isPending}
      >
        {mutation.isPending && <LoaderCircle className="animate-spin" />}
        Wyślij zgłoszenie
      </Button>
    </form>
  )
}
