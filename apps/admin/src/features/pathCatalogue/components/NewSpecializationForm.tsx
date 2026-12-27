import { CatalogueCodeExists } from '@inzpro/api-contracts/modules/path-catalogue/errors'
import { NewSpecializationPayload } from '@inzpro/api-contracts/modules/path-catalogue/requests'
import type { PathCatalogue } from '@inzpro/api-contracts/modules/path-catalogue/responses'
import {
  maxCatalogueDescriptionLength,
  maxCatalogueNameLength,
} from '@inzpro/domain/modules/qualification-paths/catalogue'
import { SpecializationCode } from '@inzpro/domain/modules/qualification-paths/specialization'
import { Button } from '@inzpro/ui/components/button'
import { FieldError, Field, FieldLabel } from '@inzpro/ui/components/field'
import { Input } from '@inzpro/ui/components/input'
import { Textarea } from '@inzpro/ui/components/textarea'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Schema } from 'effect'
import { useId } from 'react'
import { SelectField } from '~admin/components/SelectField'
import { optionalText, requiredText } from '~admin/features/content/validation'
import { m } from '~admin/paraglide/messages.js'

import { useCreateSpecializationMutation } from '../hooks/useCreateSpecializationMutation'

type NewSpecializationFormProps = {
  codes: readonly [SpecializationCode, ...Array<SpecializationCode>]
  chambers: PathCatalogue['chambers']
}

export const NewSpecializationForm = ({ codes, chambers }: NewSpecializationFormProps) => {
  const id = useId()

  const mutation = useCreateSpecializationMutation()

  const form = useForm({
    defaultValues: {
      code: codes[0],
      name: '',
      description: '',
      generalChamberId: chambers[0]?.id ?? '',
    },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: Schema.toStandardSchemaV1(
        Schema.Struct({
          code: SpecializationCode,
          name: requiredText(maxCatalogueNameLength, m['pathCatalogue.required']()),
          description: optionalText(maxCatalogueDescriptionLength, m['pathCatalogue.tooLong']()),
          generalChamberId: Schema.String,
        }),
      ),
    },
    onSubmit: ({ value }) => {
      const payload = Schema.decodeSync(NewSpecializationPayload)({
        ...value,
        name: value.name.trim(),
        description: value.description.trim() || null,
      })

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
      <form.Field name="generalChamberId">
        {field => (
          <SelectField
            label={m['pathCatalogue.chamber']()}
            value={field.state.value}
            items={chambers.map(({ id, shortName }) => ({ value: id, label: shortName }))}
            onChange={field.handleChange}
          />
        )}
      </form.Field>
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
            <FieldLabel htmlFor={`${id}-name`}>{m['pathCatalogue.name']()}</FieldLabel>
            <Input
              id={`${id}-name`}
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
            {!field.state.meta.isValid && <FieldError>{m['pathCatalogue.tooLong']()}</FieldError>}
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
