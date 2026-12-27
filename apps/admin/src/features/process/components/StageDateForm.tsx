import type { ManagedStageDate } from '@inzpro/api-contracts/modules/admin-process/responses'
import { Button } from '@inzpro/ui/components/button'
import { Checkbox } from '@inzpro/ui/components/checkbox'
import { Label } from '@inzpro/ui/components/label'
import { dateTimeInputToUtc, formatDateTimeInput, isDateTimeInput } from '@inzpro/utils/date'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Schema } from 'effect'
import { TextInputField } from '~admin/components/TextInputField'
import { recordUrl } from '~admin/features/chambers/validation'
import { m } from '~admin/paraglide/messages.js'

import { saveWithToast } from '../lib/save-with-toast'

export type StageDateValues = {
  startsAt: string
  endsAt: string | null
  isConfirmed: boolean
  sourceUrl: string
}

type StageDateFormProps = {
  date?: ManagedStageDate | undefined
  pending: boolean
  save: (entry: StageDateValues) => Promise<object | void>
}

const isFilled = (value: string) => value !== '' && isDateTimeInput(value)

const toUtc = (value: string) => dateTimeInputToUtc(value) ?? ''

export const StageDateForm = ({ date, pending, save }: StageDateFormProps) => {
  const form = useForm({
    defaultValues: {
      startsAt: formatDateTimeInput(date?.startsAt ?? null),
      endsAt: formatDateTimeInput(date?.endsAt ?? null),
      isConfirmed: date?.isConfirmed ?? false,
      sourceUrl: date?.sourceUrl ?? '',
    },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: Schema.toStandardSchemaV1(
        Schema.Struct({
          startsAt: Schema.String.check(
            Schema.makeFilter(isFilled, { message: m['process.dateInvalid']() }),
          ),
          endsAt: Schema.String.check(
            Schema.makeFilter(value => value === '' || isFilled(value), {
              message: m['process.dateInvalid'](),
            }),
          ),
          isConfirmed: Schema.Boolean,
          sourceUrl: recordUrl(),
        }).check(
          Schema.makeFilter(({ startsAt, endsAt }) =>
            endsAt === '' || toUtc(endsAt) > toUtc(startsAt)
              ? undefined
              : { path: ['endsAt'], issue: m['process.endsTooEarly']() },
          ),
        ),
      ),
    },
    onSubmit: ({ value }) =>
      saveWithToast(
        save({
          startsAt: toUtc(value.startsAt),
          endsAt: value.endsAt === '' ? null : toUtc(value.endsAt),
          isConfirmed: value.isConfirmed,
          sourceUrl: value.sourceUrl.trim(),
        }),
      ),
  })

  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    void form.handleSubmit()
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      className="flex w-full min-w-0 flex-col gap-4"
    >
      {(
        [
          ['startsAt', m['process.startsAt'](), 'datetime-local', false],
          ['endsAt', m['process.endsAt'](), 'datetime-local', true],
          ['sourceUrl', m['records.sourceUrl'](), 'url', false],
        ] as const
      ).map(([name, label, type, optional]) => (
        <form.Field
          key={name}
          name={name}
        >
          {field => (
            <TextInputField
              label={label}
              type={type}
              optional={optional}
              value={field.state.value}
              problem={field.state.meta.errors[0]?.message}
              onBlur={field.handleBlur}
              onChange={field.handleChange}
            />
          )}
        </form.Field>
      ))}
      <form.Field name="isConfirmed">
        {field => (
          <Label>
            <Checkbox
              checked={field.state.value}
              onCheckedChange={field.handleChange}
            />
            {m['process.confirmed']()}
          </Label>
        )}
      </form.Field>
      <Button
        type="submit"
        className="self-start"
        disabled={pending}
      >
        {m['records.save']()}
      </Button>
    </form>
  )
}
