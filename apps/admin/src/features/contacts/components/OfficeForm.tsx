import type { ManagedOffice } from '@inzpro/api-contracts/modules/admin-contacts/responses'
import { maxContactSortOrder } from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import { Button } from '@inzpro/ui/components/button'
import { Checkbox } from '@inzpro/ui/components/checkbox'
import { FieldError } from '@inzpro/ui/components/field'
import { Label } from '@inzpro/ui/components/label'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Schema } from 'effect'
import { TextInputField } from '~admin/components/TextInputField'
import { recordUrl, recordOrder } from '~admin/features/chambers/validation'
import { m } from '~admin/paraglide/messages.js'

import { absentWhenBlank, contactText, isEmail } from '../validation'
import { OfficeContactFields } from './OfficeContactFields'

type OfficeEntry = Omit<ManagedOffice, 'id' | 'checkedAt'>

type OfficeFormProps = {
  office?: ManagedOffice
  pending: boolean
  save: (entry: OfficeEntry) => Promise<object | void>
}

const contacts = () =>
  Schema.mutable(Schema.Array(Schema.Struct({ value: Schema.String, label: Schema.String })))

const editable = (entries: OfficeEntry['phones']) =>
  entries.map(({ value, label }) => ({ value, label: label ?? '' }))

const sent = (entries: ReadonlyArray<{ value: string; label: string }>) =>
  entries.map(({ value, label }) => ({ value: value.trim(), label: absentWhenBlank(label) }))

export const OfficeForm = ({ office, pending, save }: OfficeFormProps) => {
  const form = useForm({
    defaultValues: {
      name: office?.name ?? '',
      address: office?.address ?? '',
      openingHours: office?.openingHours ?? '',
      sortOrder: String(office?.sortOrder ?? 0),
      sourceUrl: office?.sourceUrl ?? '',
      isPrimary: office?.isPrimary ?? false,
      published: office?.published ?? false,
      phones: editable(office?.phones ?? []),
      emails: editable(office?.emails ?? []),
    },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: Schema.toStandardSchemaV1(
        Schema.Struct({
          name: contactText(),
          address: contactText(),
          openingHours: Schema.String,
          sortOrder: recordOrder(maxContactSortOrder),
          sourceUrl: recordUrl(),
          isPrimary: Schema.Boolean,
          published: Schema.Boolean,
          phones: contacts().check(
            Schema.makeFilter(entries => entries.every(entry => entry.value.trim() !== ''), {
              message: m['contacts.phoneRequired'](),
            }),
          ),
          emails: contacts().check(
            Schema.makeFilter(entries => entries.every(entry => isEmail(entry.value)), {
              message: m['contacts.emailInvalid'](),
            }),
          ),
        }),
      ),
    },
    onSubmit: ({ value }) => {
      void toast.promise(
        save({
          name: value.name.trim(),
          address: value.address.trim(),
          openingHours: absentWhenBlank(value.openingHours),
          sortOrder: Number(value.sortOrder),
          sourceUrl: value.sourceUrl.trim(),
          isPrimary: value.isPrimary,
          published: value.published,
          phones: sent(value.phones),
          emails: sent(value.emails),
        }),
        {
          loading: { title: m['records.saving']() },
          success: { title: m['records.saved']() },
          error: { title: m['records.error']() },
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
      className="flex w-full min-w-0 flex-col gap-4"
    >
      {(
        [
          ['name', m['contacts.officeName'](), false],
          ['address', m['contacts.address'](), false],
          ['openingHours', m['contacts.openingHours'](), true],
          ['sortOrder', m['records.order'](), false],
          ['sourceUrl', m['records.sourceUrl'](), false],
        ] as const
      ).map(([name, label, optional]) => (
        <form.Field
          key={name}
          name={name}
        >
          {field => (
            <TextInputField
              label={label}
              optional={optional}
              value={field.state.value}
              problem={field.state.meta.errors[0]?.message}
              onBlur={field.handleBlur}
              onChange={field.handleChange}
            />
          )}
        </form.Field>
      ))}
      <form.Field name="phones">
        {field => (
          <>
            <OfficeContactFields
              label={m['contacts.phone']()}
              addLabel={m['contacts.addPhone']()}
              entries={field.state.value}
              onChange={field.handleChange}
            />
            {field.state.meta.errors[0] && (
              <FieldError>{field.state.meta.errors[0].message}</FieldError>
            )}
          </>
        )}
      </form.Field>
      <form.Field name="emails">
        {field => (
          <>
            <OfficeContactFields
              label={m['contacts.email']()}
              addLabel={m['contacts.addEmail']()}
              entries={field.state.value}
              onChange={field.handleChange}
            />
            {field.state.meta.errors[0] && (
              <FieldError>{field.state.meta.errors[0].message}</FieldError>
            )}
          </>
        )}
      </form.Field>
      {(
        [
          ['isPrimary', m['contacts.primary']()],
          ['published', m['records.publish']()],
        ] as const
      ).map(([name, label]) => (
        <form.Field
          key={name}
          name={name}
        >
          {field => (
            <Label>
              <Checkbox
                checked={field.state.value}
                onCheckedChange={field.handleChange}
              />
              {label}
            </Label>
          )}
        </form.Field>
      ))}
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
