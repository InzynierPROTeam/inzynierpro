import { UploadedPdf } from '@inzpro/api-contracts/modules/learning-content/responses'
import { SyllabusConflict } from '@inzpro/api-contracts/modules/syllabi/errors'
import { SyllabusEditionPayload } from '@inzpro/api-contracts/modules/syllabi/requests'
import type { SyllabusOptions } from '@inzpro/api-contracts/modules/syllabi/responses'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { Button } from '@inzpro/ui/components/button'
import { Field, FieldError, FieldLabel } from '@inzpro/ui/components/field'
import { Input } from '@inzpro/ui/components/input'
import { Label } from '@inzpro/ui/components/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@inzpro/ui/components/select'
import { toast } from '@inzpro/ui/components/toast'
import { pickedDayToUtcIsoDateTime } from '@inzpro/utils/date'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { useIsMutating, useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Schema } from 'effect'
import { PdfField } from '~admin/features/sources/components/PdfField'
import { pdfUploadKey } from '~admin/features/sources/utils'
import { m } from '~admin/paraglide/messages.js'

import { createSyllabusEdition } from '../actions'
import { useInvalidateSyllabi } from '../hooks/useInvalidateSyllabi'
import { seriesLabel } from '../utils'
import { SessionChoice } from './SessionChoice'

type NewEditionFormProps = { options: SyllabusOptions }

const schema = Schema.Struct({
  seriesId: Schema.String.check(Schema.isNonEmpty()),
  number: Schema.NonEmptyString.check(Schema.isTrimmed()),
  publishedOn: Schema.NonEmptyString,
  stateDate: Schema.NonEmptyString,
  sessionIds: Schema.mutable(Schema.Array(ExamSessionId)).check(Schema.isNonEmpty()),
  pdf: Schema.NullOr(UploadedPdf),
})

type NewEdition = typeof schema.Type

export const NewEditionForm = ({ options }: NewEditionFormProps) => {
  const invalidate = useInvalidateSyllabi()
  const navigate = useNavigate()
  const uploading = useIsMutating({ mutationKey: pdfUploadKey }) > 0

  const mutation = useMutation({
    mutationFn: createSyllabusEdition,
    onSuccess: async ({ id }) => {
      await invalidate()
      await navigate({ to: '/syllabi/$editionId', params: { editionId: id }, replace: true })
    },
  })

  const blank: NewEdition = {
    seriesId: String(options.series[0]?.id ?? ''),
    number: '',
    publishedOn: '',
    stateDate: '',
    sessionIds: [],
    pdf: null,
  }

  const form = useForm({
    defaultValues: blank,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(Schema.toType(schema)) },
    onSubmitInvalid: () => toast.error({ title: m['syllabi.invalid']() }),
    onSubmit: ({ value }) => {
      if (!value.pdf) {
        toast.error({ title: m['syllabi.missingPdf']() })

        return
      }

      const payload = Schema.decodeUnknownSync(SyllabusEditionPayload)({
        seriesId: value.seriesId,
        number: value.number,
        publishedOn: pickedDayToUtcIsoDateTime(value.publishedOn),
        stateDate: pickedDayToUtcIsoDateTime(value.stateDate),
        sessionIds: sessionsOf(value.seriesId)
          .filter(session => value.sessionIds.includes(session.id))
          .map(session => session.id),
        pdfAssetId: value.pdf.id,
      })

      void toast.promise(mutation.mutateAsync({ payload }), {
        loading: { title: m['syllabi.saving']() },
        success: { title: m['syllabi.saved']() },
        error: error => ({
          title: Schema.is(SyllabusConflict)(error)
            ? m['syllabi.numberExists']()
            : m['syllabi.error'](),
        }),
      })
    },
  })

  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    void form.handleSubmit()
  }

  const sessionsOf = (seriesId: string) => {
    const series = options.series.find(item => item.id === seriesId)

    return options.sessions.filter(session => session.generalChamberId === series?.generalChamberId)
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      className="flex w-full max-w-2xl min-w-0 flex-col gap-5"
    >
      <form.Field name="seriesId">
        {field => (
          <Field>
            <FieldLabel htmlFor={field.name}>{m['syllabi.series']()}</FieldLabel>
            <Select
              value={field.state.value}
              onValueChange={value => field.handleChange(value ?? field.state.value)}
              items={options.series.map(series => ({
                value: series.id,
                label: seriesLabel(series, options),
              }))}
            >
              <SelectTrigger
                id={field.name}
                className="w-full min-w-0"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {options.series.map(series => (
                  <SelectItem
                    key={series.id}
                    value={series.id}
                  >
                    {seriesLabel(series, options)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}
      </form.Field>
      <form.Field name="number">
        {field => (
          <Label className="flex-col items-start">
            {m['syllabi.number']()}
            <Input
              aria-required="true"
              value={field.state.value}
              onBlur={field.handleBlur}
              aria-invalid={!field.state.meta.isValid}
              onChange={event => field.handleChange(event.target.value)}
            />
            {!field.state.meta.isValid && <FieldError>{m['syllabi.required']()}</FieldError>}
          </Label>
        )}
      </form.Field>
      <form.Field name="publishedOn">
        {field => (
          <Label className="flex-col items-start">
            {m['syllabi.publishedOn']()}
            <Input
              type="date"
              aria-required="true"
              value={field.state.value}
              onBlur={field.handleBlur}
              aria-invalid={!field.state.meta.isValid}
              onChange={event => field.handleChange(event.target.value)}
            />
          </Label>
        )}
      </form.Field>
      <form.Field name="stateDate">
        {field => (
          <Label className="flex-col items-start">
            {m['syllabi.stateDate']()}
            <Input
              type="date"
              aria-required="true"
              value={field.state.value}
              onBlur={field.handleBlur}
              aria-invalid={!field.state.meta.isValid}
              onChange={event => field.handleChange(event.target.value)}
            />
          </Label>
        )}
      </form.Field>
      <form.Subscribe selector={state => state.values.seriesId}>
        {seriesId => (
          <form.Field name="sessionIds">
            {field => (
              <fieldset className="flex min-w-0 flex-col gap-2">
                <legend className="mb-2 text-sm font-medium">{m['syllabi.sessions']()}</legend>
                {sessionsOf(seriesId).map(session => (
                  <SessionChoice
                    key={session.id}
                    session={session}
                    selected={field.state.value}
                    onChange={field.handleChange}
                  />
                ))}
                {!field.state.meta.isValid && (
                  <FieldError>{m['syllabi.sessionsRequired']()}</FieldError>
                )}
              </fieldset>
            )}
          </form.Field>
        )}
      </form.Subscribe>
      <form.Field name="pdf">
        {field => (
          <PdfField
            value={field.state.value}
            url={null}
            onChange={field.handleChange}
          />
        )}
      </form.Field>
      <Button
        type="submit"
        className="self-start"
        disabled={uploading || mutation.isPending}
      >
        {m['syllabi.save']()}
      </Button>
    </form>
  )
}
