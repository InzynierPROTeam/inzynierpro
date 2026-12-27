import { SetDistrictChamberPayload } from '@inzpro/api-contracts/modules/preparation/requests'
import type { UserQualificationPath } from '@inzpro/api-contracts/modules/preparation/responses'
import { Button } from '@inzpro/ui/components/button'
import { Field, FieldDescription, FieldLabel } from '@inzpro/ui/components/field'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { authenticatedRouteApi } from '~platform/features/auth/utils'

import { useSetDistrictChamberMutation } from '../hooks/useSetDistrictChamberMutation'
import { DistrictChamberSelect } from './DistrictChamberSelect'

type DistrictChamberChooserProps = {
  path: UserQualificationPath
  onSaved?: () => void
}

export const DistrictChamberChooser = ({ path, onSaved }: DistrictChamberChooserProps) => {
  const { session } = authenticatedRouteApi.useRouteContext()
  const current = path.districtChamber
  const mutation = useSetDistrictChamberMutation(session.user.id)

  const defaultValues: typeof SetDistrictChamberPayload.Encoded = {
    districtChamberId: current?.id ?? null,
  }

  const form = useForm({
    defaultValues,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(SetDistrictChamberPayload) },
    onSubmit: ({ value }) =>
      toast
        .promise(
          mutation.mutateAsync({
            params: { qualificationPathId: path.id },
            payload: Schema.decodeSync(SetDistrictChamberPayload)(value),
          }),
          {
            loading: { title: 'Zapisywanie izby…' },
            success: { title: 'Zapisano izbę okręgową' },
            error: { title: 'Nie udało się zapisać izby. Spróbuj ponownie.' },
          },
        )
        .then(onSaved, constVoid),
  })

  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    void form.handleSubmit()
  }

  return (
    <form
      onSubmit={submit}
      className="flex flex-col gap-4"
    >
      <form.Field name="districtChamberId">
        {field => (
          <Field>
            <FieldLabel htmlFor="district-chamber">Twoja izba okręgowa</FieldLabel>
            <DistrictChamberSelect
              id="district-chamber"
              path={path}
              value={field.state.value}
              onValueChange={field.handleChange}
              disabled={mutation.isPending}
            />
            <FieldDescription>
              Wybór dotyczy tylko tej ścieżki nauki. Możesz go zmienić lub usunąć.
            </FieldDescription>
          </Field>
        )}
      </form.Field>
      <form.Subscribe selector={state => state.values.districtChamberId}>
        {value => (
          <Button
            type="submit"
            className="self-start"
            disabled={mutation.isPending || value === (current?.id ?? null)}
          >
            Zapisz izbę
          </Button>
        )}
      </form.Subscribe>
    </form>
  )
}
