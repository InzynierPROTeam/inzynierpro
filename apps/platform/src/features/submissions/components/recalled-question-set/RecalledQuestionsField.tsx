import { maxRecalledQuestionsPerSet } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { Button } from '@inzpro/ui/components/button'
import { FieldDescription, FieldLegend, FieldSet } from '@inzpro/ui/components/field'
import { Plus } from 'lucide-react'
import type React from 'react'

import type { RecalledQuestionSetFormApi } from '../../hooks/useRecalledQuestionSetForm'
import { emptyRecalledQuestion } from '../../validation'
import { RecalledQuestionFields } from './RecalledQuestionFields'

type RecalledQuestionsFieldProps = {
  form: RecalledQuestionSetFormApi
  disabled: boolean
}

export const RecalledQuestionsField: React.FC<RecalledQuestionsFieldProps> = ({
  form,
  disabled,
}) => (
  <form.Field
    name="items"
    mode="array"
  >
    {field => {
      const isFull = field.state.value.length >= maxRecalledQuestionsPerSet

      return (
        <FieldSet>
          <FieldLegend>Pytania</FieldLegend>
          <FieldDescription>
            Zapisz pytania tak, jak je pamiętasz. Odpowiedzi nie są potrzebne.
          </FieldDescription>
          {field.state.value.map((_, index) => (
            <RecalledQuestionFields
              key={index}
              form={form}
              index={index}
              onRemove={field.state.value.length > 1 ? () => field.removeValue(index) : undefined}
              disabled={disabled}
            />
          ))}
          <Button
            type="button"
            variant="outline"
            className="self-start"
            onClick={() => field.pushValue(emptyRecalledQuestion)}
            disabled={disabled || isFull}
          >
            <Plus />
            Kolejne pytanie
          </Button>
          {isFull && (
            <p className="text-muted-foreground text-sm">
              Jeden zestaw może mieć maksymalnie {maxRecalledQuestionsPerSet} pytań. Kolejne pytania
              możesz wysłać w nowym zestawie.
            </p>
          )}
        </FieldSet>
      )
    }}
  </form.Field>
)
