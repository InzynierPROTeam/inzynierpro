import { CatalogueCodeExists } from '@inzpro/api-contracts/modules/path-catalogue/errors'
import { NewSpecializationPayload } from '@inzpro/api-contracts/modules/path-catalogue/requests'
import type { PathCatalogue } from '@inzpro/api-contracts/modules/path-catalogue/responses'
import {
  CatalogueCode,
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
import { useNavigate } from '@tanstack/react-router'
import { Schema } from 'effect'
import { SelectField } from '~admin/components/SelectField'
import { optionalText, requiredText } from '~admin/features/content/validation'
import { m } from '~admin/paraglide/messages.js'

import { createSpecialization } from '../actions'
import { useInvalidatePathCatalogue } from '../hooks/useInvalidatePathCatalogue'

type NewSpecializationFormProps = { chambers: PathCatalogue['chambers'] }

export const NewSpecializationForm = ({ chambers }: NewSpecializationFormProps) => {
  const invalidate = useInvalidatePathCatalogue()
  const navigate = useNavigate()

  const mutation = useMutation({
    mutationFn: createSpecialization,
    onSuccess: async () => {
      await invalidate()
      await navigate({ to: '/specializations', replace: true })
    },
  })

  const form = useForm({
    defaultValues: {
      code: '',
      name: '',
      description: '',
      generalChamberId: chambers[0]?.id ?? '',
    },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: Schema.toStandardSchemaV1(
        Schema.Struct({
          code: CatalogueCode,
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
            {!field.state.meta.isValid && <FieldError>{m['pathCatalogue.tooLong']()}</FieldError>}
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
