import {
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
import {
  ChoiceCombobox,
  ChoiceComboboxContent,
  ChoiceComboboxTrigger,
} from '~admin/components/ChoiceCombobox'
import { m } from '~admin/paraglide/messages.js'

import type { DraftForm } from '../hooks/useDraftForm'
import { referenceKindNames } from '../utils/labels'
import { DocumentChoices, DocumentLabel } from './DocumentChoices'
import { ReferenceLocator } from './ReferenceLocator'

type ReferenceFieldProps = {
  form: DraftForm
  index: number
  count: number
  disabled: boolean
  onMove: (to: number) => void
  onRemove: () => void
}

export const ReferenceField: React.FC<ReferenceFieldProps> = ({
  form,
  index,
  count,
  disabled,
  onMove,
  onRemove,
}) => {
  const number = index + 1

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
      <form.Field name={`references[${index}].documentId`}>
        {field => {
          const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid

          const changeDocument = (documentId: string) => {
            field.handleChange(documentId)
            form.setFieldValue(`references[${index}].address`, '')
            form.setFieldValue(`references[${index}].page`, '')
          }

          return (
            <Field data-invalid={isInvalid}>
              <FieldLabel htmlFor={field.name}>{m['content.document']()}</FieldLabel>
              <ChoiceCombobox
                value={field.state.value}
                onValueChange={changeDocument}
                disabled={disabled}
              >
                <ChoiceComboboxTrigger
                  id={field.name}
                  className="w-full"
                  aria-invalid={isInvalid}
                >
                  {Schema.is(ReferenceDocumentId)(field.state.value) ? (
                    <DocumentLabel documentId={field.state.value} />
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
              {isInvalid && <FieldError errors={field.state.meta.errors} />}
            </Field>
          )
        }}
      </form.Field>
      <ReferenceLocator
        form={form}
        index={index}
        disabled={disabled}
      />
      <form.Field name={`references[${index}].kind`}>
        {field => (
          <Field>
            <FieldLabel htmlFor={field.name}>{m['content.referenceKind']()}</FieldLabel>
            <Select
              value={field.state.value}
              onValueChange={value =>
                Schema.is(QuestionReferenceKind)(value) && field.handleChange(value)
              }
              disabled={disabled}
            >
              <SelectTrigger
                id={field.name}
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
        )}
      </form.Field>
      <form.Field name={`references[${index}].isCritical`}>
        {field => (
          <Label>
            <Checkbox
              checked={field.state.value}
              onCheckedChange={field.handleChange}
              disabled={disabled}
            />
            {m['content.essential']()}
          </Label>
        )}
      </form.Field>
    </div>
  )
}
