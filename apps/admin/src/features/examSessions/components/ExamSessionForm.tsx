import type { ManagedChambers } from '@inzpro/api-contracts/modules/admin-chambers/responses'
import {
  closesSelectionAfterExams,
  maxExamSessionNameLength,
} from '@inzpro/domain/modules/exam-calendar/exam-session'
import { Button } from '@inzpro/ui/components/button'
import { Checkbox } from '@inzpro/ui/components/checkbox'
import { Label } from '@inzpro/ui/components/label'
import { toast } from '@inzpro/ui/components/toast'
import { dateTimeInputToUtc, formatDateTimeInput, isDateTimeInput } from '@inzpro/utils/date'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Schema } from 'effect'
import { SelectField } from '~admin/components/SelectField'
import { TextInputField } from '~admin/components/TextInputField'
import { recordUrl } from '~admin/features/chambers/validation'
import { requiredText } from '~admin/features/content/validation'
import { m } from '~admin/paraglide/messages.js'

type ExamSessionValues = {
  generalChamberId: string
  name: string
  writtenAt: string
  isConfirmed: boolean
  oralPlanningAt: string
  selectionClosesAt: string
  published: boolean
  sourceUrl: string
}

type ExamSessionFormProps = {
  entry: ExamSessionValues
  generalChambers?: ManagedChambers['generalChambers']
  pending: boolean
  save: (entry: ExamSessionValues) => Promise<object | void>
}

const dateTime = () =>
  Schema.String.check(
    Schema.makeFilter(value => value !== '' && isDateTimeInput(value), {
      message: m['examSessions.dateInvalid'](),
    }),
  )

const toUtc = (value: string) => dateTimeInputToUtc(value) ?? ''

export const ExamSessionForm = ({
  entry,
  generalChambers,
  pending,
  save,
}: ExamSessionFormProps) => {
  const form = useForm({
    defaultValues: {
      ...entry,
      writtenAt: formatDateTimeInput(entry.writtenAt || null),
      oralPlanningAt: formatDateTimeInput(entry.oralPlanningAt || null),
      selectionClosesAt: formatDateTimeInput(entry.selectionClosesAt || null),
    },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: Schema.toStandardSchemaV1(
        Schema.Struct({
          generalChamberId: Schema.String,
          name: requiredText(maxExamSessionNameLength, m['examSessions.required']()),
          writtenAt: dateTime(),
          isConfirmed: Schema.Boolean,
          oralPlanningAt: dateTime(),
          selectionClosesAt: dateTime(),
          published: Schema.Boolean,
          sourceUrl: recordUrl(),
        }).check(
          Schema.makeFilter(value =>
            closesSelectionAfterExams({
              writtenAt: toUtc(value.writtenAt),
              oralPlanningAt: toUtc(value.oralPlanningAt),
              selectionClosesAt: toUtc(value.selectionClosesAt),
            })
              ? undefined
              : { path: ['selectionClosesAt'], issue: m['examSessions.closesTooEarly']() },
          ),
        ),
      ),
    },
    onSubmit: ({ value }) => {
      void toast.promise(
        save({
          ...value,
          name: value.name.trim(),
          sourceUrl: value.sourceUrl.trim(),
          writtenAt: toUtc(value.writtenAt),
          oralPlanningAt: toUtc(value.oralPlanningAt),
          selectionClosesAt: toUtc(value.selectionClosesAt),
        }),
        {
          loading: { title: m['chambers.saving']() },
          success: { title: m['chambers.saved']() },
          error: { title: m['chambers.error']() },
        },
      )
    },
  })

  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    void form.handleSubmit()
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      className="flex w-full max-w-2xl min-w-0 flex-col gap-5"
    >
      {generalChambers && (
        <form.Field name="generalChamberId">
          {field => (
            <SelectField
              label={m['examSessions.generalChamber']()}
              value={field.state.value}
              items={generalChambers.map(({ id, shortName }) => ({ value: id, label: shortName }))}
              onChange={field.handleChange}
            />
          )}
        </form.Field>
      )}
      <form.Field name="name">
        {field => (
          <TextInputField
            label={m['examSessions.name']()}
            value={field.state.value}
            problem={field.state.meta.errors[0]?.message}
            onBlur={field.handleBlur}
            onChange={field.handleChange}
          />
        )}
      </form.Field>
      <form.Field name="writtenAt">
        {field => (
          <TextInputField
            label={m['examSessions.writtenAt']()}
            type="datetime-local"
            value={field.state.value}
            problem={field.state.meta.errors[0]?.message}
            onBlur={field.handleBlur}
            onChange={field.handleChange}
          />
        )}
      </form.Field>
      <form.Field name="isConfirmed">
        {field => (
          <Label>
            <Checkbox
              checked={field.state.value}
              onCheckedChange={field.handleChange}
            />
            {m['examSessions.confirmed']()}
          </Label>
        )}
      </form.Field>
      <form.Field name="oralPlanningAt">
        {field => (
          <TextInputField
            label={m['examSessions.oralPlanningAt']()}
            type="datetime-local"
            value={field.state.value}
            problem={field.state.meta.errors[0]?.message}
            onBlur={field.handleBlur}
            onChange={field.handleChange}
          />
        )}
      </form.Field>
      <form.Field name="selectionClosesAt">
        {field => (
          <TextInputField
            label={m['examSessions.selectionClosesAt']()}
            type="datetime-local"
            value={field.state.value}
            problem={field.state.meta.errors[0]?.message}
            onBlur={field.handleBlur}
            onChange={field.handleChange}
          />
        )}
      </form.Field>
      <form.Field name="sourceUrl">
        {field => (
          <TextInputField
            label={m['records.sourceUrl']()}
            type="url"
            value={field.state.value}
            problem={field.state.meta.errors[0]?.message}
            onBlur={field.handleBlur}
            onChange={field.handleChange}
          />
        )}
      </form.Field>
      <form.Field name="published">
        {field => (
          <Label>
            <Checkbox
              checked={field.state.value}
              onCheckedChange={field.handleChange}
            />
            {m['examSessions.publish']()}
          </Label>
        )}
      </form.Field>
      <Button
        type="submit"
        className="self-start"
        disabled={pending}
      >
        {m['chambers.save']()}
      </Button>
    </form>
  )
}
