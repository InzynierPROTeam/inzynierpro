import type { SubmitAppReportError } from '@inzpro/api-client/modules/submissions'
import {
  AppReportCategory,
  appReportCategoryValues,
  AppReportPageUrl,
  AppReportText,
  appReportTextMaxLength,
  bugAppReport,
  ideaAppReport,
  otherAppReport,
} from '@inzpro/domain/modules/submissions/app-report'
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
import { useRouterState } from '@tanstack/react-router'
import { Predicate, Schema } from 'effect'
import { Bug, Lightbulb, LoaderCircle, type LucideIcon, MessageCircleMore } from 'lucide-react'
import type React from 'react'
import { RadioCard } from '~platform/components/RadioCard'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { env } from '~platform/lib/env'

import { useSubmissionId } from '../../hooks/useSubmissionId'
import { useSubmitAppReportMutation } from '../../hooks/useSubmitAppReportMutation'
import { appReportCategoryLabels } from '../../utils'

const appReportSchema = Schema.Struct({
  category: Schema.String.check(
    Schema.makeFilter(Schema.is(AppReportCategory), { message: 'Wybierz rodzaj zgłoszenia.' }),
  ).pipe(Schema.decodeTo(AppReportCategory)),
  text: Schema.String.check(
    Schema.isPattern(/\S/, { message: 'Opisz problem lub pomysł.' }),
    Schema.isMaxLength(appReportTextMaxLength, {
      message: `Opis może mieć maksymalnie ${appReportTextMaxLength} znaków.`,
    }),
  ),
})

const reportErrorMessage = (error: SubmitAppReportError | Error) =>
  Predicate.isTagged(error, 'RateLimitExceeded')
    ? 'Wysłano dziś zbyt wiele zgłoszeń. Spróbuj ponownie jutro.'
    : 'Nie udało się wysłać zgłoszenia. Spróbuj ponownie.'

const appReportCategoryIcons = {
  [bugAppReport]: Bug,
  [ideaAppReport]: Lightbulb,
  [otherAppReport]: MessageCircleMore,
} satisfies Record<AppReportCategory, LucideIcon>

const emptyValues: typeof appReportSchema.Encoded = { category: '', text: '' }

const categoryFieldId = 'app-report-category'

type AppReportFormProps = { onDone: () => void }

export const AppReportForm: React.FC<AppReportFormProps> = ({ onDone }) => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  const pageHref = useRouterState({ select: state => state.location.href })
  const mutation = useSubmitAppReportMutation(user.id)
  const submissionIdFor = useSubmissionId()

  const form = useForm({
    defaultValues: emptyValues,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(appReportSchema) },
    onSubmit: ({ value }) => {
      const { category, text } = Schema.decodeSync(appReportSchema)(value)

      const report = {
        category,
        text: AppReportText.make(text.trim()),
        pageUrl: AppReportPageUrl.make(new URL(pageHref, window.location.origin).href),
        clientVersion: ClientVersion.make(env.VITE_RELEASE_SHA),
      }

      return toast
        .promise(
          mutation.mutateAsync({
            payload: { ...report, submissionId: submissionIdFor(report) },
          }),
          {
            loading: { title: 'Wysyłanie zgłoszenia...' },
            success: () => ({
              title: 'Dziękujemy za zgłoszenie.',
              description: 'Jego status sprawdzisz w profilu, w „Moich zgłoszeniach”.',
            }),
            error: (error: SubmitAppReportError | Error) => ({ title: reportErrorMessage(error) }),
          },
        )
        .then(onDone, () => undefined)
    },
  })

  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()

    void form.handleSubmit()
  }

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={submit}
      noValidate
    >
      <form.Field name="category">
        {field => {
          const isInvalid = !field.state.meta.isValid

          return (
            <FieldSet data-invalid={isInvalid}>
              <FieldLegend
                id={categoryFieldId}
                variant="label"
              >
                Rodzaj zgłoszenia
              </FieldLegend>
              <RadioGroup
                aria-labelledby={categoryFieldId}
                aria-invalid={isInvalid}
                value={field.state.value}
                onValueChange={(value: string) => field.handleChange(value)}
                disabled={mutation.isPending}
                className="sm:grid-cols-3"
              >
                {appReportCategoryValues.map(category => (
                  <RadioCard
                    key={category}
                    value={category}
                    label={appReportCategoryLabels[category]}
                    icon={appReportCategoryIcons[category]}
                  />
                ))}
              </RadioGroup>
              {isInvalid && <FieldError errors={field.state.meta.errors} />}
            </FieldSet>
          )
        }}
      </form.Field>
      <form.Field name="text">
        {field => {
          const isInvalid = !field.state.meta.isValid

          return (
            <Field data-invalid={isInvalid}>
              <FieldLabel htmlFor={field.name}>Opis</FieldLabel>
              <Textarea
                id={field.name}
                name={field.name}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={event => field.handleChange(event.target.value)}
                aria-invalid={isInvalid}
                placeholder="Co nie działa albo co możemy ulepszyć?"
                disabled={mutation.isPending}
                className="min-h-32"
              />
              <FieldDescription className="text-2xs text-right">
                {field.state.value.length}/{appReportTextMaxLength} znaków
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
