import type { ManagedWebsite } from '@inzpro/api-contracts/modules/admin-contacts/responses'
import { maxContactSortOrder } from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import {
  chamberWebsiteKinds,
  ChamberWebsiteKind,
  websiteKind,
} from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import { Button } from '@inzpro/ui/components/button'
import { Checkbox } from '@inzpro/ui/components/checkbox'
import { Label } from '@inzpro/ui/components/label'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Schema } from 'effect'
import { SelectField } from '~admin/components/SelectField'
import { TextInputField } from '~admin/components/TextInputField'
import { recordUrl, recordOrder } from '~admin/features/chambers/validation'
import { m } from '~admin/paraglide/messages.js'

import { websiteKindLabel } from '../lib/website-kind-label'
import { absentWhenBlank } from '../validation'

type WebsiteEntry = Omit<ManagedWebsite, 'id' | 'checkedAt'>

type WebsiteFormProps = {
  website?: ManagedWebsite
  pending: boolean
  save: (entry: WebsiteEntry) => Promise<object | void>
}

export const WebsiteForm = ({ website, pending, save }: WebsiteFormProps) => {
  const form = useForm({
    defaultValues: {
      url: website?.url ?? '',
      label: website?.label ?? '',
      kind: website?.kind ?? websiteKind,
      sortOrder: String(website?.sortOrder ?? 0),
      sourceUrl: website?.sourceUrl ?? '',
      published: website?.published ?? false,
    },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: Schema.toStandardSchemaV1(
        Schema.Struct({
          url: recordUrl(),
          label: Schema.String,
          kind: ChamberWebsiteKind,
          sortOrder: recordOrder(maxContactSortOrder),
          sourceUrl: recordUrl(),
          published: Schema.Boolean,
        }),
      ),
    },
    onSubmit: ({ value }) => {
      void toast.promise(
        save({
          url: value.url.trim(),
          label: absentWhenBlank(value.label),
          kind: value.kind,
          sortOrder: Number(value.sortOrder),
          sourceUrl: value.sourceUrl.trim(),
          published: value.published,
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
      <form.Field name="kind">
        {field => (
          <SelectField
            label={m['contacts.kind']()}
            value={field.state.value}
            items={chamberWebsiteKinds.map(value => ({ value, label: websiteKindLabel(value) }))}
            onChange={field.handleChange}
          />
        )}
      </form.Field>
      {(
        [
          ['url', m['contacts.url'](), false],
          ['label', m['contacts.label'](), true],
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
      <form.Field name="published">
        {field => (
          <Label>
            <Checkbox
              checked={field.state.value}
              onCheckedChange={field.handleChange}
            />
            {m['records.publish']()}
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
