import {
  maxCatalogueDescriptionLength,
  maxCatalogueNameLength,
} from '@inzpro/domain/modules/qualification-paths/catalogue'
import { Button } from '@inzpro/ui/components/button'
import { FieldError } from '@inzpro/ui/components/field'
import { Input } from '@inzpro/ui/components/input'
import { Label } from '@inzpro/ui/components/label'
import { Textarea } from '@inzpro/ui/components/textarea'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { useMutation } from '@tanstack/react-query'
import { Schema } from 'effect'
import { optionalText, requiredText } from '~admin/features/content/validation'
import { m } from '~admin/paraglide/messages.js'

import { useInvalidatePathCatalogue } from '../hooks/useInvalidatePathCatalogue'

type Entry = { name: string; description: string | null }

type CatalogueEntryFormProps = {
  code: string
  name: string
  description?: string | null
  save: (entry: Entry) => Promise<void>
}

export const CatalogueEntryForm = ({ code, name, description, save }: CatalogueEntryFormProps) => {
  const invalidate = useInvalidatePathCatalogue()
  const mutation = useMutation({ mutationFn: save, onSuccess: invalidate })

  const form = useForm({
    defaultValues: { name, description: description ?? '' },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: Schema.toStandardSchemaV1(
        Schema.Struct({
          name: requiredText(maxCatalogueNameLength, m['pathCatalogue.required']()),
          description: optionalText(maxCatalogueDescriptionLength, m['pathCatalogue.tooLong']()),
        }),
      ),
    },
    onSubmit: ({ value }) => {
      void toast.promise(
        mutation.mutateAsync({
          name: value.name.trim(),
          description: value.description.trim() || null,
        }),
        {
          loading: { title: m['pathCatalogue.saving']() },
          success: { title: m['pathCatalogue.saved']() },
          error: { title: m['pathCatalogue.error']() },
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
      aria-label={name}
      onSubmit={submit}
      className="flex min-w-0 flex-col gap-2 py-3"
    >
      <p className="text-muted-foreground text-xs wrap-anywhere">{code}</p>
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
            {!field.state.meta.isValid && (
              <FieldError>{field.state.meta.errors[0]?.message}</FieldError>
            )}
          </Label>
        )}
      </form.Field>
      {description !== undefined && (
        <form.Field name="description">
          {field => (
            <Label className="flex-col items-start">
              {m['pathCatalogue.description']()}
              <Textarea
                value={field.state.value}
                onBlur={field.handleBlur}
                aria-invalid={!field.state.meta.isValid}
                onChange={event => field.handleChange(event.target.value)}
              />
              {!field.state.meta.isValid && (
                <FieldError>{field.state.meta.errors[0]?.message}</FieldError>
              )}
            </Label>
          )}
        </form.Field>
      )}
      <Button
        type="submit"
        variant="outline"
        size="sm"
        className="self-start"
        disabled={mutation.isPending}
      >
        {m['pathCatalogue.save']()}
      </Button>
    </form>
  )
}
