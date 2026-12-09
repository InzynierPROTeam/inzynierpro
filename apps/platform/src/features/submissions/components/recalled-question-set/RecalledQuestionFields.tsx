import {
  meaningCertainWording,
  recalledQuestionTextMaxLength,
  unsureWording,
  verbatimWording,
  type WordingCertainty,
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
import { Item, ItemContent, ItemHeader, ItemTitle } from '@inzpro/ui/components/item'
import { RadioGroup } from '@inzpro/ui/components/radio-group'
import { Textarea } from '@inzpro/ui/components/textarea'
import { CircleHelp, Lightbulb, type LucideIcon, Quote, Trash2 } from 'lucide-react'
import type React from 'react'
import { RadioCard } from '~platform/components/RadioCard'

import type { RecalledQuestionSetFormApi } from '../../hooks/useRecalledQuestionSetForm'
import { wordingCertaintyLabels } from '../../utils'

const wordingCertaintyIcons = {
  [verbatimWording]: Quote,
  [meaningCertainWording]: Lightbulb,
  [unsureWording]: CircleHelp,
} satisfies Record<WordingCertainty, LucideIcon>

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
    <Item
      variant="dashed"
      size="lg"
      role="group"
      aria-labelledby={`${fieldId}-title`}
    >
      <ItemHeader className="min-h-8">
        <ItemTitle id={`${fieldId}-title`}>Pytanie {number}</ItemTitle>
        {onRemove !== undefined && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onRemove}
            disabled={disabled}
          >
            <Trash2 />
            Usuń
          </Button>
        )}
      </ItemHeader>
      <ItemContent className="@container/question basis-full gap-5">
        <form.Field name={`items[${index}].text`}>
          {field => (
            <Field data-invalid={!field.state.meta.isValid}>
              <FieldLabel htmlFor={`${fieldId}-text`}>Treść pytania</FieldLabel>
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
                Jak dobrze pamiętasz to pytanie?
              </FieldLegend>
              <RadioGroup
                aria-labelledby={`${fieldId}-title ${fieldId}-certainty`}
                aria-invalid={!field.state.meta.isValid}
                className="@xl/question:grid-cols-3"
                value={field.state.value}
                onValueChange={(value: string) => field.handleChange(value)}
                disabled={disabled}
              >
                {wordingCertaintyValues.map(certainty => (
                  <RadioCard
                    key={certainty}
                    value={certainty}
                    label={wordingCertaintyLabels[certainty]}
                    icon={wordingCertaintyIcons[certainty]}
                  />
                ))}
              </RadioGroup>
              <FieldError errors={field.state.meta.errors} />
            </FieldSet>
          )}
        </form.Field>
        <form.Field name={`items[${index}].note`}>
          {field => (
            <Field data-invalid={!field.state.meta.isValid}>
              <FieldLabel htmlFor={`${fieldId}-note`}>Uwaga (opcjonalnie)</FieldLabel>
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
      </ItemContent>
    </Item>
  )
}
