import { StartEliBuildPayload } from '@inzpro/api-contracts/modules/learning-content/requests'
import { Button } from '@inzpro/ui/components/button'
import { Field, FieldError } from '@inzpro/ui/components/field'
import { Input } from '@inzpro/ui/components/input'
import { Label } from '@inzpro/ui/components/label'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { useMutation } from '@tanstack/react-query'
import { Schema } from 'effect'
import { m } from '~admin/paraglide/messages.js'

import { startEliBuild } from '../actions'
import { eliBuildRouteApi } from '../utils'

const formSchema = Schema.Struct({ identifier: StartEliBuildPayload.fields.identifier })

export const EliBuildForm = () => {
  const navigate = eliBuildRouteApi.useNavigate()

  const mutation = useMutation({
    mutationFn: startEliBuild,
    onSuccess: ({ id }) => navigate({ search: { buildId: id }, replace: true }),
  })

  const form = useForm({
    defaultValues: { identifier: '' },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(formSchema) },
    onSubmit: ({ value }) => {
      const payload = Schema.decodeSync(formSchema)(value)

      void toast.promise(mutation.mutateAsync({ payload }), {
        loading: { title: m['sources.eliSubmitting']() },
        success: { title: m['sources.eliSubmitted']() },
        error: { title: m['sources.error']() },
      })
    },
  })

  const submitForm = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    void form.handleSubmit()
  }

  return (
    <form
      noValidate
      className="flex w-full max-w-2xl min-w-0 flex-col gap-5"
      onSubmit={submitForm}
    >
      <fieldset
        disabled={mutation.isPending}
        className="flex min-w-0 flex-col gap-5"
      >
        <form.Field name="identifier">
          {field => (
            <Field>
              <Label className="flex-col items-start">
                {m['sources.eliInput']()}
                <Input
                  aria-required
                  aria-invalid={!field.state.meta.isValid}
                  placeholder={m['sources.eliExample']()}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={event => field.handleChange(event.target.value)}
                />
              </Label>
              {!field.state.meta.isValid && <FieldError>{m['sources.eliInvalid']()}</FieldError>}
            </Field>
          )}
        </form.Field>
        <Button
          className="self-start"
          type="submit"
        >
          {m['sources.eliStart']()}
        </Button>
      </fieldset>
    </form>
  )
}
