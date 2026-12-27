import { ManagedCategoryPayload } from '@inzpro/api-contracts/modules/oral-categories/requests'
import {
  maxOralCategoryDescriptionLength,
  maxOralCategoryNameLength,
} from '@inzpro/domain/modules/learning-content/oral-question-category'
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

type CategoryFormProps = {
  name: string
  description: string | null
  pending: boolean
  save: (payload: typeof ManagedCategoryPayload.Type) => Promise<void>
}

export const CategoryForm = ({ name, description, pending, save }: CategoryFormProps) => {
  const id = useId()

  const form = useForm({
    defaultValues: { name, description: description ?? '' },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: Schema.toStandardSchemaV1(
        Schema.Struct({
          name: requiredText(maxOralCategoryNameLength, m['oralCategories.required']()),
          description: optionalText(
            maxOralCategoryDescriptionLength,
            m['oralCategories.tooLong'](),
          ),
        }),
      ),
    },
    onSubmit: ({ value }) => {
      const payload = Schema.decodeSync(ManagedCategoryPayload)({
        name: value.name.trim(),
        description: value.description.trim() || null,
      })

      void toast.promise(save(payload), {
        loading: { title: m['oralCategories.saving']() },
        success: { title: m['oralCategories.saved']() },
        error: { title: m['oralCategories.error']() },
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
      className="flex w-full max-w-2xl min-w-0 flex-col gap-4"
    >
      <form.Field name="name">
        {field => (
          <Field data-invalid={!field.state.meta.isValid}>
            <FieldLabel htmlFor={`${id}-name`}>{m['oralCategories.name']()}</FieldLabel>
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
      <form.Field name="description">
        {field => (
          <Field data-invalid={!field.state.meta.isValid}>
            <FieldLabel htmlFor={`${id}-description`}>
              {m['oralCategories.description']()}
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
      <Button
        type="submit"
        className="self-start"
        disabled={pending}
      >
        {m['oralCategories.save']()}
      </Button>
    </form>
  )
}
