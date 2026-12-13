import type { ListOralChambersRes } from '@inzpro/api-client/modules/oral-content'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { listOralChambersQueryOptions } from '@inzpro/queries/modules/oral-content/queries'
import { Field, FieldError, FieldLabel } from '@inzpro/ui/components/field'
import { Schema } from 'effect'
import { useId } from 'react'
import {
  ChoiceCombobox,
  ChoiceComboboxContent,
  ChoiceComboboxResults,
  ChoiceComboboxTrigger,
  SelectedChoice,
} from '~admin/components/ChoiceCombobox'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { choicesRequest, selectedChoiceRequest } from '~admin/lib/choice-requests'
import { m } from '~admin/paraglide/messages.js'

const toChoices = ({ data, meta }: ListOralChambersRes) => ({
  data: data.map(({ id, name }) => ({ value: id, label: name })),
  meta,
})

type ChamberFieldProps = {
  value: string
  errors: Array<{ message?: string } | undefined>
  invalid: boolean
  disabled: boolean
  onChange: (value: string) => void
}

export const ChamberField: React.FC<ChamberFieldProps> = ({
  value,
  errors,
  invalid,
  disabled,
  onChange,
}) => {
  const id = useId()
  const { session } = staffRouteApi.useRouteContext()

  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor={id}>{m['oralContent.chamber']()}</FieldLabel>
      <ChoiceCombobox
        value={value}
        onValueChange={onChange}
        disabled={disabled}
      >
        <ChoiceComboboxTrigger
          id={id}
          className="w-full"
        >
          {Schema.is(DistrictChamberId)(value) ? (
            <SelectedChoice
              options={{
                ...listOralChambersQueryOptions(
                  apiHttpClient,
                  session.user.id,
                  selectedChoiceRequest(value),
                ),
                select: ({ data }) => data[0]?.name,
              }}
            />
          ) : (
            m['oralContent.chooseChamber']()
          )}
        </ChoiceComboboxTrigger>
        <ChoiceComboboxContent searchLabel={m['oralContent.searchChamber']()}>
          <ChoiceComboboxResults
            options={request => ({
              ...listOralChambersQueryOptions(
                apiHttpClient,
                session.user.id,
                choicesRequest(request),
              ),
              select: toChoices,
            })}
          />
        </ChoiceComboboxContent>
      </ChoiceCombobox>
      {invalid && <FieldError errors={errors} />}
    </Field>
  )
}
