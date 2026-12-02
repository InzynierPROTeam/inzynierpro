import {
  recalledQuestionTextMaxLength,
  wordingCertaintyValues,
} from '@inzpro/domain/modules/submissions/recalled-question-set'
import { Button } from '@inzpro/ui/components/button'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@inzpro/ui/components/field'
import { Input } from '@inzpro/ui/components/input'
import { RadioGroup, RadioGroupItem } from '@inzpro/ui/components/radio-group'
import { Textarea } from '@inzpro/ui/components/textarea'
import { Trash2 } from 'lucide-react'
import type React from 'react'

import type { RecalledQuestionSetFormApi } from '../../hooks/useRecalledQuestionSetForm'
import { wordingCertaintyLabels } from '../../utils'

type RecalledQuestionFieldsProps = {
  form: RecalledQuestionSetFormApi
  index: number
  onRemove: (() => void) | undefined
  disabled: boolean
}

export const RecalledQuestionFields: React.FC<RecalledQuestionFieldsProps> = ({
  form,
  index,
  onRemove,
  disabled,
}) => {
  const number = index + 1
  const fieldId = `recalled-question-${index}`

  return (
    <FieldSet className="flex flex-col gap-4 rounded-lg border p-4">
      <div className="flex items-center justify-between gap-2">
        <FieldLegend variant="label">Pytanie {number}</FieldLegend>
        {onRemove !== undefined && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onRemove}
            disabled={disabled}
          >
            <Trash2 />
            Usuń pytanie {number}
          </Button>
        )}
      </div>
      <form.Field name={`items[${index}].text`}>
        {field => (
          <Field data-invalid={!field.state.meta.isValid}>
            <FieldLabel htmlFor={`${fieldId}-text`}>Treść pytania {number}</FieldLabel>
            <Textarea
              id={`${fieldId}-text`}
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={event => field.handleChange(event.target.value)}
              aria-invalid={!field.state.meta.isValid}
              placeholder="Zapisz pytanie tak, jak je pamiętasz. Odpowiedź nie jest potrzebna."
              disabled={disabled}
            />
            <FieldDescription className="text-2xs text-right">
              {field.state.value.length}/{recalledQuestionTextMaxLength} znaków
            </FieldDescription>
            <FieldError errors={field.state.meta.errors} />
          </Field>
        )}
      </form.Field>
      <form.Field name={`items[${index}].wordingCertainty`}>
        {field => (
          <FieldSet data-invalid={!field.state.meta.isValid}>
            <FieldLegend
              id={`${fieldId}-certainty`}
              variant="label"
            >
              Jak dobrze pamiętasz pytanie {number}?
            </FieldLegend>
            <RadioGroup
              aria-labelledby={`${fieldId}-certainty`}
              aria-invalid={!field.state.meta.isValid}
              value={field.state.value}
              onValueChange={(value: string) => field.handleChange(value)}
              disabled={disabled}
            >
              {wordingCertaintyValues.map(certainty => (
                <Field
                  key={certainty}
                  orientation="horizontal"
                >
                  <RadioGroupItem
                    id={`${fieldId}-certainty-${certainty}`}
                    value={certainty}
                  />
                  <FieldLabel htmlFor={`${fieldId}-certainty-${certainty}`}>
                    {wordingCertaintyLabels[certainty]}
                  </FieldLabel>
                </Field>
              ))}
            </RadioGroup>
            <FieldError errors={field.state.meta.errors} />
          </FieldSet>
        )}
      </form.Field>
      <form.Field name={`items[${index}].note`}>
        {field => (
          <Field data-invalid={!field.state.meta.isValid}>
            <FieldLabel htmlFor={`${fieldId}-note`}>
              Uwaga do pytania {number} (opcjonalnie)
            </FieldLabel>
            <Input
              id={`${fieldId}-note`}
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={event => field.handleChange(event.target.value)}
              aria-invalid={!field.state.meta.isValid}
              disabled={disabled}
            />
            <FieldError errors={field.state.meta.errors} />
          </Field>
        )}
      </form.Field>
    </FieldSet>
  )
}
