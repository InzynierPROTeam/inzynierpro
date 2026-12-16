import { RecordRelocationPayload } from '@inzpro/api-contracts/modules/learning-content/requests'
import { Button } from '@inzpro/ui/components/button'
import { Input } from '@inzpro/ui/components/input'
import { Label } from '@inzpro/ui/components/label'
import { toast } from '@inzpro/ui/components/toast'
import { useForm, useSelector, revalidateLogic } from '@tanstack/react-form'
import { useNavigate } from '@tanstack/react-router'
import { Schema } from 'effect'
import { m } from '~admin/paraglide/messages.js'

import { recordRelocation } from '../actions'
import { useInvalidateSources } from '../hooks/useInvalidateSources'
import { editionRouteApi, treeToast } from '../utils'

export const RelocationForm = () => {
  const params = editionRouteApi.useParams()
  const navigate = useNavigate()
  const invalidate = useInvalidateSources()

  const form = useForm({
    defaultValues: { fromAddress: '', toAddress: '', reason: '' },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(RecordRelocationPayload) },
    onSubmitInvalid: () => toast.error({ title: m['sources.treeError']() }),
    onSubmit: async ({ value }) => {
      const saving = recordRelocation({
        params,
        payload: Schema.decodeSync(RecordRelocationPayload)(value),
      })
        .then(invalidate)
        .then(() => navigate({ to: '/sources/editions/$editionId', params, replace: true }))

      void toast.promise(saving, treeToast())
      await saving.catch(() => undefined)
    },
  })

  const busy = useSelector(form.store, state => state.isSubmitting)

  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    void form.handleSubmit()
  }

  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <p className="text-muted-foreground mt-2 text-sm">{m['sources.moveHint']()}</p>
      <form
        className="flex flex-col items-start gap-4"
        onSubmit={submit}
      >
        {(['fromAddress', 'toAddress', 'reason'] as const).map(name => (
          <form.Field
            key={name}
            name={name}
          >
            {field => (
              <Label className="w-full min-w-0 flex-col items-start">
                {{
                  fromAddress: m['sources.fromAddress'],
                  toAddress: m['sources.toAddress'],
                  reason: m['sources.moveReason'],
                }[name]()}
                <Input
                  value={field.state.value}
                  disabled={busy}
                  aria-invalid={!field.state.meta.isValid}
                  onChange={event => field.handleChange(event.target.value)}
                />
              </Label>
            )}
          </form.Field>
        ))}
        <Button
          type="submit"

          disabled={busy}
        >
          {m['sources.recordMove']()}
        </Button>
      </form>
    </div>
  )
}
