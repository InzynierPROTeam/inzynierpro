import {
  canBeEssential,
  QuestionReferenceKind,
  questionReferenceKindValues,
} from '@inzpro/domain/modules/learning-content/question-reference'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Button } from '@inzpro/ui/components/button'
import { Checkbox } from '@inzpro/ui/components/checkbox'
import { Field, FieldError, FieldLabel } from '@inzpro/ui/components/field'
import { Label } from '@inzpro/ui/components/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@inzpro/ui/components/select'
import { Schema } from 'effect'
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react'
import { useId } from 'react'
import {
  ChoiceCombobox,
  ChoiceComboboxContent,
  ChoiceComboboxTrigger,
} from '~admin/components/ChoiceCombobox'
import { m } from '~admin/paraglide/messages.js'

import { referenceKindNames } from '../utils/labels'
import type { DraftReferenceValue } from '../validation'
import { DocumentChoices, DocumentLabel } from './DocumentChoices'
import { ReferenceLocator } from './ReferenceLocator'

type ReferenceFieldProps = {
  reference: DraftReferenceValue
  onChange: (value: DraftReferenceValue) => void
  index: number
  count: number
  disabled: boolean
  onMove: (to: number) => void
  onRemove: () => void
}

export const ReferenceField: React.FC<ReferenceFieldProps> = ({
  reference,
  onChange,
  index,
  count,
  disabled,
  onMove,
  onRemove,
}) => {
  const number = index + 1
  const fieldId = useId()
  const hasDocument = Schema.is(ReferenceDocumentId)(reference.documentId)

  const changeDocument = (documentId: string) =>
    onChange({ ...reference, documentId, address: '', page: '' })

  const changeKind = (kind: string | null) =>
    Schema.is(QuestionReferenceKind)(kind) &&
    onChange({ ...reference, kind, isCritical: reference.isCritical && canBeEssential(kind) })

  return (
    <div
      role="group"
      aria-label={m['content.referenceNumber']({ number })}
      className="flex min-w-0 flex-col gap-3 rounded-2xl border p-3"
    >
      <div className="flex items-center gap-1">
        <span className="min-w-0 flex-1 text-sm font-medium">
          {m['content.referenceNumber']({ number })}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon-md"
          aria-label={m['content.moveUp']()}
          onClick={() => onMove(index - 1)}
          disabled={disabled || index === 0}
        >
          <ArrowUp />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-md"
          aria-label={m['content.moveDown']()}
          onClick={() => onMove(index + 1)}
          disabled={disabled || number === count}
        >
          <ArrowDown />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-md"
          aria-label={m['content.removeReference']()}
          onClick={onRemove}
          disabled={disabled}
        >
          <Trash2 />
        </Button>
      </div>
      <Field data-invalid={!hasDocument}>
        <FieldLabel htmlFor={`${fieldId}-document`}>{m['content.document']()}</FieldLabel>
        <ChoiceCombobox
          value={reference.documentId}
          onValueChange={changeDocument}
          disabled={disabled}
        >
          <ChoiceComboboxTrigger
            id={`${fieldId}-document`}
            className="w-full"
          >
            {Schema.is(ReferenceDocumentId)(reference.documentId) ? (
              <DocumentLabel documentId={reference.documentId} />
            ) : (
              <span className="text-muted-foreground truncate">
                {m['content.chooseDocument']()}
              </span>
            )}
          </ChoiceComboboxTrigger>
          <ChoiceComboboxContent searchLabel={m['common.searchDocument']()}>
            <DocumentChoices />
          </ChoiceComboboxContent>
        </ChoiceCombobox>
        {!hasDocument && <FieldError>{m['content.documentRequired']()}</FieldError>}
      </Field>
      <ReferenceLocator
        reference={reference}
        onChange={onChange}
        disabled={disabled}
      />
      <Field>
        <FieldLabel htmlFor={`${fieldId}-kind`}>{m['content.referenceKind']()}</FieldLabel>
        <Select
          value={reference.kind}
          onValueChange={changeKind}
          disabled={disabled}
        >
          <SelectTrigger
            id={`${fieldId}-kind`}
            className="w-full"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {questionReferenceKindValues.map(kind => (
              <SelectItem
                key={kind}
                value={kind}
              >
                {referenceKindNames[kind]()}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      {canBeEssential(reference.kind) && (
        <Label>
          <Checkbox
            checked={reference.isCritical}
            onCheckedChange={isCritical => onChange({ ...reference, isCritical })}
            disabled={disabled}
          />
          {m['content.essential']()}
        </Label>
      )}
    </div>
  )
}
