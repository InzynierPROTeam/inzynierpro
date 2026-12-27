import { CatalogueCodeExists } from '@inzpro/api-contracts/modules/path-catalogue/errors'
import { NewCatalogueEntryPayload } from '@inzpro/api-contracts/modules/path-catalogue/requests'
import { Button } from '@inzpro/ui/components/button'
import { FieldError } from '@inzpro/ui/components/field'
import { Input } from '@inzpro/ui/components/input'
import { Label } from '@inzpro/ui/components/label'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { useMutation } from '@tanstack/react-query'
import { Schema } from 'effect'
import { m } from '~admin/paraglide/messages.js'

import { useInvalidatePathCatalogue } from '../hooks/useInvalidatePathCatalogue'

type NewEntryFormProps = {
  create: (request: {
    payload: typeof NewCatalogueEntryPayload.Type
  }) => Promise<{ readonly id: string }>
  onCreated: () => Promise<void>
}

const blank: typeof NewCatalogueEntryPayload.Encoded = { code: '', name: '' }

export const NewEntryForm = ({ create, onCreated }: NewEntryFormProps) => {
  const invalidate = useInvalidatePathCatalogue()

  const mutation = useMutation({
    mutationFn: create,
    onSuccess: async () => {
      await invalidate()
      await onCreated()
    },
  })

  const form = useForm({
    defaultValues: blank,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(NewCatalogueEntryPayload) },
    onSubmit: ({ value }) => {
      const payload = Schema.decodeSync(NewCatalogueEntryPayload)(value)

      void toast.promise(mutation.mutateAsync({ payload }), {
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
          <Label className="flex-col items-start">
            {m['pathCatalogue.code']()}
            <Input
              aria-required="true"
              value={field.state.value}
              onBlur={field.handleBlur}
              aria-invalid={!field.state.meta.isValid}
              onChange={event => field.handleChange(event.target.value)}
            />
            <span className="text-muted-foreground text-xs">{m['pathCatalogue.codeHint']()}</span>
            {!field.state.meta.isValid && (
              <FieldError>{m['pathCatalogue.codeInvalid']()}</FieldError>
            )}
          </Label>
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
