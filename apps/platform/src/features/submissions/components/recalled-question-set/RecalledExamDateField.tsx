import { POLAND_TIME_ZONE } from '@inzpro/config/localization'
import { Button } from '@inzpro/ui/components/button'
import { DatePicker } from '@inzpro/ui/components/date-picker'
import { Field, FieldDescription, FieldLabel } from '@inzpro/ui/components/field'
import {
  addWarsawDays,
  getCurrentDate,
  pickedDayToUtcIsoDateTime,
  toPickerDate,
} from '@inzpro/utils/date'
import type React from 'react'

import type { RecalledQuestionSetFormApi } from '../../hooks/useRecalledQuestionSetForm'

const firstPickerDay = toPickerDate(addWarsawDays(getCurrentDate(), -730))
const lastPickerDay = toPickerDate(addWarsawDays(getCurrentDate(), 365))

type RecalledExamDateFieldProps = {
  form: RecalledQuestionSetFormApi
  disabled: boolean
}

export const RecalledExamDateField: React.FC<RecalledExamDateFieldProps> = ({ form, disabled }) => (
  <form.Field name="examDate">
    {field => (
      <Field>
        <FieldLabel htmlFor="recalled-set-date">Data egzaminu</FieldLabel>
        <div className="flex gap-2">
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
          {field.state.value !== null && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => field.handleChange(null)}
              disabled={disabled}
            >
              Wyczyść datę
            </Button>
          )}
        </div>
        <FieldDescription>
          Zmiany dotyczą tylko tego zgłoszenia. Twoje ustawienia ścieżki pozostaną bez zmian.
        </FieldDescription>
      </Field>
    )}
  </form.Field>
)
