import type { DistrictChamber } from '@inzpro/api-contracts/modules/exam-calendar/responses'
import { Field, FieldLabel } from '@inzpro/ui/components/field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@inzpro/ui/components/select'
import type React from 'react'

import type { RecalledQuestionSetFormApi } from '../../hooks/useRecalledQuestionSetForm'

type RecalledExamChamberFieldProps = {
  form: RecalledQuestionSetFormApi
  chambers: ReadonlyArray<DistrictChamber>
  disabled: boolean
}

export const RecalledExamChamberField: React.FC<RecalledExamChamberFieldProps> = ({
  form,
  chambers,
  disabled,
}) => {
  const items = [
    { value: null, label: 'Nie wybrano izby' },
    ...chambers.map(chamber => ({ value: chamber.id, label: chamber.name })),
  ]

  return (
    <form.Field name="districtChamberId">
      {field => (
        <Field>
          <FieldLabel htmlFor="recalled-set-chamber">Izba okręgowa</FieldLabel>
          <Select
            items={items}
            value={field.state.value}
            onValueChange={field.handleChange}
            disabled={disabled}
          >
            <SelectTrigger
              id="recalled-set-chamber"
              className="w-full"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {items.map(item => (
                <SelectItem
                  key={item.value ?? 'none'}
                  value={item.value}
                >
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      )}
    </form.Field>
  )
}
