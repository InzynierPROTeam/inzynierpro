import { POLAND_TIME_ZONE } from '@inzpro/config/localization'
import { DatePicker } from '@inzpro/ui/components/date-picker'
import { Field, FieldLabel } from '@inzpro/ui/components/field'
import {
  addWarsawDays,
  getCurrentDate,
  pickedDayToUtcIsoDateTime,
  toPickerDate,
} from '@inzpro/utils/date'
import type React from 'react'

import type { RecalledQuestionSetFormApi } from '../../hooks/useRecalledQuestionSetForm'

const earliestDayOffset = -730
const latestDayOffset = 365

const firstPickerDay = toPickerDate(addWarsawDays(getCurrentDate(), earliestDayOffset))
const lastPickerDay = toPickerDate(addWarsawDays(getCurrentDate(), latestDayOffset))

type RecalledExamDateFieldProps = {
  form: RecalledQuestionSetFormApi
  disabled: boolean
}

export const RecalledExamDateField: React.FC<RecalledExamDateFieldProps> = ({ form, disabled }) => (
  <form.Field name="examDate">
    {field => (
      <Field>
        <FieldLabel htmlFor="recalled-set-date">Data egzaminu</FieldLabel>
        <DatePicker
          id="recalled-set-date"
          placeholder="Nie znam daty"
          timeZone={POLAND_TIME_ZONE}
          value={field.state.value === null ? null : toPickerDate(field.state.value)}
          onChange={date => field.handleChange(pickedDayToUtcIsoDateTime(date))}
          startMonth={firstPickerDay}
          endMonth={lastPickerDay}
          disabled={disabled}
        />
      </Field>
    )}
  </form.Field>
)
