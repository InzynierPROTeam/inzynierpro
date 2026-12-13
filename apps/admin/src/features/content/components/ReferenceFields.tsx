import { maximumQuestionReferences } from '@inzpro/domain/modules/learning-content/question-reference'
import { Button } from '@inzpro/ui/components/button'
import { FieldError, FieldLegend, FieldSet } from '@inzpro/ui/components/field'
import { Plus } from 'lucide-react'
import { m } from '~admin/paraglide/messages.js'

import { newReference } from '../utils/draft'
import type { DraftReferenceValue } from '../validation'
import { ReferenceField } from './ReferenceField'

type ReferenceFieldsProps = {
  references: ReadonlyArray<DraftReferenceValue>
  defaultDocumentId: string
  disabled: boolean
  errors: Array<{ message?: string } | undefined>
  invalid: boolean
  onChange: (index: number, value: DraftReferenceValue) => void
  onMove: (from: number, to: number) => void
  onRemove: (index: number) => void
  onAdd: (value: DraftReferenceValue) => void
}

export const ReferenceFields: React.FC<ReferenceFieldsProps> = ({
  references,
  defaultDocumentId,
  disabled,
  errors,
  invalid,
  onChange,
  onMove,
  onRemove,
  onAdd,
}) => (
  <FieldSet data-invalid={invalid}>
    <FieldLegend variant="label">{m['content.references']()}</FieldLegend>
    {references.map((reference, index) => (
      <ReferenceField
        key={reference.key}
        reference={reference}
        onChange={value => onChange(index, value)}
        index={index}
        count={references.length}
        disabled={disabled}
        onMove={to => onMove(index, to)}
        onRemove={() => onRemove(index)}
      />
    ))}
    {invalid && <FieldError errors={errors} />}
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="self-start"
      onClick={() => onAdd(newReference(defaultDocumentId))}
      disabled={disabled || references.length >= maximumQuestionReferences}
    >
      <Plus />
      {m['content.addReference']()}
    </Button>
  </FieldSet>
)
