import { CatalogueCodeExists } from '@inzpro/api-contracts/modules/path-catalogue/errors'
import { maxCatalogueNameLength } from '@inzpro/domain/modules/qualification-paths/catalogue'
import { Button } from '@inzpro/ui/components/button'
import { FieldError } from '@inzpro/ui/components/field'
import { Input } from '@inzpro/ui/components/input'
import { Label } from '@inzpro/ui/components/label'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { useMutation } from '@tanstack/react-query'
import { Schema } from 'effect'
import { SelectField } from '~admin/components/SelectField'
import { requiredText } from '~admin/features/content/validation'
import { m } from '~admin/paraglide/messages.js'

import { useInvalidatePathCatalogue } from '../hooks/useInvalidatePathCatalogue'

type Entry = { code: string; name: string }

type NewEntryFormProps = {
  codes: readonly [string, ...Array<string>]
  create: (entry: Entry) => Promise<{ readonly id: string }>
  onCreated: () => Promise<void>
}

export const NewEntryForm = ({ codes, create, onCreated }: NewEntryFormProps) => {
  const invalidate = useInvalidatePathCatalogue()

  const mutation = useMutation({
    mutationFn: create,
    onSuccess: async () => {
      await invalidate()
      await onCreated()
    },
  })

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
          <Label className="flex-col items-start">
            {m['pathCatalogue.name']()}
            <Input
              aria-required="true"
              value={field.state.value}
              onBlur={field.handleBlur}
              aria-invalid={!field.state.meta.isValid}
              onChange={event => field.handleChange(event.target.value)}
            />
            {!field.state.meta.isValid && <FieldError>{m['pathCatalogue.required']()}</FieldError>}
          </Label>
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
