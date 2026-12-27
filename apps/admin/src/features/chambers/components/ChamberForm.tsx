import type {
  CreateDistrictChamberError,
  EditDistrictChamberError,
} from '@inzpro/api-client/modules/admin-chambers'
import {
  DistrictChamberCodeExists,
  DistrictChamberOrderExists,
} from '@inzpro/api-contracts/modules/admin-chambers/errors'
import {
  type DistrictChamberCode,
  maxDistrictChamberNameLength,
  maxDistrictChamberShortNameLength,
  maxDistrictChamberSortOrder,
} from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { Button } from '@inzpro/ui/components/button'
import { Checkbox } from '@inzpro/ui/components/checkbox'
import { Label } from '@inzpro/ui/components/label'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Schema } from 'effect'
import { SelectField } from '~admin/components/SelectField'
import { TextInputField } from '~admin/components/TextInputField'
import { recordUrl } from '~admin/features/chambers/validation'
import { requiredText } from '~admin/features/content/validation'
import { m } from '~admin/paraglide/messages.js'

type ChamberEntry = {
  code: string
  name: string
  shortName: string
  sortOrder: number
  published: boolean
  sourceUrl: string
}

type ChamberFormProps = {
  entry: ChamberEntry
  codes?: ReadonlyArray<DistrictChamberCode>
  pending: boolean
  save: (entry: ChamberEntry) => Promise<object | void>
}

const digits = /^\d+$/

const isOrder = (value: string) =>
  digits.test(value) && Number(value) <= maxDistrictChamberSortOrder

const failureTitle = (error: CreateDistrictChamberError | EditDistrictChamberError) => {
  if (Schema.is(DistrictChamberOrderExists)(error)) {
    return m['chambers.orderTaken']()
  }

  return Schema.is(DistrictChamberCodeExists)(error)
    ? m['chambers.codeTaken']()
    : m['chambers.error']()
}

export const ChamberForm = ({ entry, codes, pending, save }: ChamberFormProps) => {
  const form = useForm({
    defaultValues: { ...entry, sortOrder: String(entry.sortOrder) },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: Schema.toStandardSchemaV1(
        Schema.Struct({
          code: Schema.String,
          name: requiredText(maxDistrictChamberNameLength, m['chambers.required']()),
          shortName: requiredText(maxDistrictChamberShortNameLength, m['chambers.required']()),
          sortOrder: Schema.String.check(
            Schema.makeFilter(isOrder, { message: m['chambers.orderInvalid']() }),
          ),
          published: Schema.Boolean,
          sourceUrl: recordUrl(),
        }),
      ),
    },
    onSubmit: ({ value }) => {
      void toast.promise(
        save({
          code: value.code,
          name: value.name.trim(),
          shortName: value.shortName.trim(),
          sortOrder: Number(value.sortOrder),
          published: value.published,
          sourceUrl: value.sourceUrl.trim(),
        }),
        {
          loading: { title: m['chambers.saving']() },
          success: { title: m['chambers.saved']() },
          error: (error: CreateDistrictChamberError | EditDistrictChamberError) => ({
            title: failureTitle(error),
          }),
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
      {codes && (
        <form.Field name="code">
          {field => (
            <SelectField
              label={m['chambers.code']()}
              value={field.state.value}
              items={codes.map(value => ({ value, label: value }))}
              onChange={field.handleChange}
            />
          )}
        </form.Field>
      )}
      <form.Field name="name">
        {field => (
          <TextInputField
            label={m['chambers.name']()}
            value={field.state.value}
            problem={field.state.meta.errors[0]?.message}
            onBlur={field.handleBlur}
            onChange={field.handleChange}
          />
        )}
      </form.Field>
      <form.Field name="shortName">
        {field => (
          <TextInputField
            label={m['chambers.shortName']()}
            value={field.state.value}
            problem={field.state.meta.errors[0]?.message}
            onBlur={field.handleBlur}
            onChange={field.handleChange}
          />
        )}
      </form.Field>
      <form.Field name="sortOrder">
        {field => (
          <TextInputField
            label={m['chambers.order']()}
            type="number"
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
            {m['chambers.publish']()}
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
