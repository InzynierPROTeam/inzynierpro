import { CataloguePathExists } from '@inzpro/api-contracts/modules/path-catalogue/errors'
import { CataloguePathPayload } from '@inzpro/api-contracts/modules/path-catalogue/requests'
import type { PathCatalogue } from '@inzpro/api-contracts/modules/path-catalogue/responses'
import { Button } from '@inzpro/ui/components/button'
import { FieldError } from '@inzpro/ui/components/field'
import { Input } from '@inzpro/ui/components/input'
import { Label } from '@inzpro/ui/components/label'
import { toast } from '@inzpro/ui/components/toast'
import { joinWithDivider } from '@inzpro/utils/string'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Schema } from 'effect'
import { m } from '~admin/paraglide/messages.js'

import { createPath } from '../actions'
import { useInvalidatePathCatalogue } from '../hooks/useInvalidatePathCatalogue'
import { CataloguePartSelect } from './CataloguePartSelect'

type NewPathFormProps = { catalogue: PathCatalogue }

export const NewPathForm = ({ catalogue }: NewPathFormProps) => {
  const invalidate = useInvalidatePathCatalogue()
  const navigate = useNavigate()

  const mutation = useMutation({
    mutationFn: createPath,
    onSuccess: async () => {
      await invalidate()
      await navigate({ to: '/path-catalogue', replace: true })
    },
  })

  const blank: typeof CataloguePathPayload.Encoded = {
    name: '',
    specializationId: catalogue.specializations[0]?.id ?? '',
    qualificationKindId: catalogue.kinds[0]?.id ?? '',
    qualificationScopeId: catalogue.scopes[0]?.id ?? '',
  }

  const form = useForm({
    defaultValues: blank,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(CataloguePathPayload) },
    onSubmit: ({ value }) => {
      const payload = Schema.decodeSync(CataloguePathPayload)(value)

      void toast.promise(mutation.mutateAsync({ payload }), {
        loading: { title: m['pathCatalogue.saving']() },
        success: { title: m['pathCatalogue.saved']() },
        error: error => ({
          title: Schema.is(CataloguePathExists)(error)
            ? m['pathCatalogue.pathExists']()
            : m['pathCatalogue.error'](),
        }),
      })
    },
  })

  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    void form.handleSubmit()
  }

  const chamberOf = (chamberId: string) =>
    catalogue.chambers.find(chamber => chamber.id === chamberId)?.shortName

  return (
    <form
      noValidate
      onSubmit={submit}
      className="flex w-full max-w-2xl min-w-0 flex-col gap-5"
    >
      <form.Field name="specializationId">
        {field => (
          <CataloguePartSelect
            label={m['pathCatalogue.specialization']()}
            value={field.state.value}
            items={catalogue.specializations.map(specialization => ({
              value: specialization.id,
              label: joinWithDivider([
                specialization.name,
                chamberOf(specialization.generalChamberId),
              ]),
            }))}
            onChange={field.handleChange}
          />
        )}
      </form.Field>
      <form.Field name="qualificationKindId">
        {field => (
          <CataloguePartSelect
            label={m['pathCatalogue.kind']()}
            value={field.state.value}
            items={catalogue.kinds.map(({ id, name }) => ({ value: id, label: name }))}
            onChange={field.handleChange}
          />
        )}
      </form.Field>
      <form.Field name="qualificationScopeId">
        {field => (
          <CataloguePartSelect
            label={m['pathCatalogue.scope']()}
            value={field.state.value}
            items={catalogue.scopes.map(({ id, name }) => ({ value: id, label: name }))}
            onChange={field.handleChange}
          />
        )}
      </form.Field>
      <form.Field name="name">
        {field => (
          <Label className="flex-col items-start">
            {m['pathCatalogue.pathName']()}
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
      <p className="text-muted-foreground text-sm">{m['pathCatalogue.newPathHint']()}</p>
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
