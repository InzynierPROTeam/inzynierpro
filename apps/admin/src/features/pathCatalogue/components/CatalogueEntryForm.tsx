import {
  maxCatalogueDescriptionLength,
  maxCatalogueNameLength,
} from '@inzpro/domain/modules/qualification-paths/catalogue'
import { Button } from '@inzpro/ui/components/button'
import { FieldError, Field, FieldLabel } from '@inzpro/ui/components/field'
import { Input } from '@inzpro/ui/components/input'
import { Textarea } from '@inzpro/ui/components/textarea'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Schema } from 'effect'
import { useId } from 'react'
import { optionalText, requiredText } from '~admin/features/content/validation'
import { m } from '~admin/paraglide/messages.js'

import { useSaveCatalogueEntryMutation } from '../hooks/useSaveCatalogueEntryMutation'

type Entry = { name: string; description: string | null }

type CatalogueEntryFormProps = {
  name: string
  description?: string | null
  save: (entry: Entry) => Promise<void>
}

export const CatalogueEntryForm = ({ name, description, save }: CatalogueEntryFormProps) => {
  const id = useId()
  const mutation = useSaveCatalogueEntryMutation(save)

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
      className="flex w-full max-w-2xl min-w-0 flex-col gap-4"
    >
      <form.Field name="name">
        {field => (
          <Field data-invalid={!field.state.meta.isValid}>
            <FieldLabel htmlFor={`${id}-name`}>{m['pathCatalogue.name']()}</FieldLabel>
            <Input
              id={`${id}-name`}
              aria-required="true"
              value={field.state.value}
              onBlur={field.handleBlur}
              aria-invalid={!field.state.meta.isValid}
              onChange={event => field.handleChange(event.target.value)}
            />
            {!field.state.meta.isValid && (
              <FieldError>{field.state.meta.errors[0]?.message}</FieldError>
            )}
          </Field>
        )}
      </form.Field>
      {description !== undefined && (
        <form.Field name="description">
          {field => (
            <Field data-invalid={!field.state.meta.isValid}>
              <FieldLabel htmlFor={`${id}-description`}>
                {m['pathCatalogue.description']()}
              </FieldLabel>
              <Textarea
                id={`${id}-description`}
                value={field.state.value}
                onBlur={field.handleBlur}
                aria-invalid={!field.state.meta.isValid}
                onChange={event => field.handleChange(event.target.value)}
              />
              {!field.state.meta.isValid && (
                <FieldError>{field.state.meta.errors[0]?.message}</FieldError>
              )}
            </Field>
          )}
        </form.Field>
      )}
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
