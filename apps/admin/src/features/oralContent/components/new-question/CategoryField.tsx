import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { Field, FieldError, FieldLabel } from '@inzpro/ui/components/field'
import { Schema } from 'effect'
import { useId } from 'react'
import {
  ChoiceCombobox,
  ChoiceComboboxContent,
  ChoiceComboboxTrigger,
} from '~admin/components/ChoiceCombobox'
import { m } from '~admin/paraglide/messages.js'

import { CategoryChoices } from '../CategoryChoices'
import { CategoryLabel } from '../CategoryLabel'

type CategoryFieldProps = {
  value: string
  errors: Array<{ message?: string } | undefined>
  invalid: boolean
  disabled: boolean
  onChange: (value: string) => void
}

export const CategoryField: React.FC<CategoryFieldProps> = ({
  value,
  errors,
  invalid,
  disabled,
  onChange,
}) => {
  const id = useId()

  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor={id}>{m['oralContent.category']()}</FieldLabel>
      <ChoiceCombobox
        value={value}
        disabled={disabled}
        onValueChange={onChange}
      >
        <ChoiceComboboxTrigger
          id={id}
          className="w-full"
        >
          {Schema.is(OralQuestionCategoryId)(value) ? (
            <CategoryLabel categoryId={value} />
          ) : (
            m['oralContent.chooseCategory']()
          )}
        </ChoiceComboboxTrigger>
        <ChoiceComboboxContent searchLabel={m['oralContent.searchCategory']()}>
          <CategoryChoices />
        </ChoiceComboboxContent>
      </ChoiceCombobox>
      {invalid && <FieldError errors={errors} />}
    </Field>
  )
}
