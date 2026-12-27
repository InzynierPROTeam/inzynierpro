import { CatalogueCodeExists } from '@inzpro/api-contracts/modules/path-catalogue/errors'
import { maxCatalogueNameLength } from '@inzpro/domain/modules/qualification-paths/catalogue'
import { Button } from '@inzpro/ui/components/button'
import { FieldError, Field, FieldLabel } from '@inzpro/ui/components/field'
import { Input } from '@inzpro/ui/components/input'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Schema } from 'effect'
import { useId } from 'react'
import { SelectField } from '~admin/components/SelectField'
import { requiredText } from '~admin/features/content/validation'
import { m } from '~admin/paraglide/messages.js'

import { useCreateCatalogueEntryMutation } from '../hooks/useCreateCatalogueEntryMutation'

type Entry = { code: string; name: string }

type NewEntryFormProps = {
  codes: readonly [string, ...Array<string>]
  create: (entry: Entry) => Promise<{ readonly id: string }>
  onCreated: () => Promise<void>
}

export const NewEntryForm = ({ codes, create, onCreated }: NewEntryFormProps) => {
  const id = useId()

  const mutation = useCreateCatalogueEntryMutation({ create, onCreated })

  const form = useForm({
    defaultValues: { code: codes[0], name: '' },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: Schema.toStandardSchemaV1(
        Schema.Struct({
          code: Schema.String,
          name: requiredText(maxCatalogueNameLength, m['pathCatalogue.required']()),
        }),
      ),
    },
    onSubmit: ({ value }) => {
      void toast.promise(mutation.mutateAsync({ code: value.code, name: value.name.trim() }), {
        loading: { title: m['pathCatalogue.saving']() },
        success: { title: m['pathCatalogue.saved']() },
        error: error => ({
          title: Schema.is(CatalogueCodeExists)(error)
            ? m['pathCatalogue.codeExists']()
            : m['pathCatalogue.error'](),
        }),
      })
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
      <form.Field name="code">
        {field => (
          <SelectField
            label={m['pathCatalogue.code']()}
            value={field.state.value}
            items={codes.map(code => ({ value: code, label: code }))}
            onChange={field.handleChange}
          />
        )}
      </form.Field>
      <form.Field name="name">
        {field => (
          <Field data-invalid={!field.state.meta.isValid}>
            <FieldLabel htmlFor={id}>{m['pathCatalogue.name']()}</FieldLabel>
            <Input
              id={id}
              aria-required="true"
              value={field.state.value}
              onBlur={field.handleBlur}
              aria-invalid={!field.state.meta.isValid}
              onChange={event => field.handleChange(event.target.value)}
            />
            {!field.state.meta.isValid && <FieldError>{m['pathCatalogue.required']()}</FieldError>}
          </Field>
        )}
      </form.Field>
      <Button
        type="submit"
        className="self-start"
        disabled={mutation.isPending}
      >
        {m['pathCatalogue.save']()}
      </Button>
    </form>
  )
}
