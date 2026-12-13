import { maximumQuestionReferences } from '@inzpro/domain/modules/learning-content/question-reference'
import { Button } from '@inzpro/ui/components/button'
import { FieldError, FieldLegend, FieldSet } from '@inzpro/ui/components/field'
import { Plus } from 'lucide-react'
import { m } from '~admin/paraglide/messages.js'

import type { DraftForm } from '../hooks/useDraftForm'
import { newReference } from '../utils/draft'
import { ReferenceField } from './ReferenceField'

type ReferenceFieldsProps = {
  form: DraftForm
  disabled: boolean
}

export const ReferenceFields: React.FC<ReferenceFieldsProps> = ({ form, disabled }) => (
  <form.Field
    name="references"
    mode="array"
  >
    {references => (
      <FieldSet data-invalid={!references.state.meta.isValid}>
        <FieldLegend variant="label">{m['content.references']()}</FieldLegend>
        {references.state.value.map((reference, index) => (
          <ReferenceField
            key={reference.key}
            form={form}
            index={index}
            count={references.state.value.length}
            disabled={disabled}
            onMove={to => references.moveValue(index, to)}
            onRemove={() => references.removeValue(index)}
          />
        ))}
        {!references.state.meta.isValid && <FieldError errors={references.state.meta.errors} />}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="self-start"
          onClick={() => references.pushValue(newReference(form.state.values.documentId))}
          disabled={disabled || references.state.value.length >= maximumQuestionReferences}
        >
          <Plus />
          {m['content.addReference']()}
        </Button>
      </FieldSet>
    )}
  </form.Field>
)
