import type {
  ExamBlueprintOptions,
  ManagedExamBlueprint,
} from '@inzpro/api-contracts/modules/exam-blueprints/responses'
import { Button } from '@inzpro/ui/components/button'
import { Checkbox } from '@inzpro/ui/components/checkbox'
import { FieldError, Field, FieldLabel } from '@inzpro/ui/components/field'
import { Input } from '@inzpro/ui/components/input'
import { Label } from '@inzpro/ui/components/label'
import { useId } from 'react'
import { EmptyMessage } from '~admin/components/EmptyMessage'
import { m } from '~admin/paraglide/messages.js'

import { selectableDocuments, type BlueprintSectionValue } from '../lib/blueprint-form'
import { BlueprintNumberField } from './BlueprintNumberField'

type BlueprintSectionFieldsProps = {
  position: number
  section: BlueprintSectionValue
  nameProblem: string | undefined
  countProblem: string | undefined
  documents: ExamBlueprintOptions['documents']
  pathIds: ManagedExamBlueprint['pathIds']
  onChange: (section: BlueprintSectionValue) => void
  onRemove: () => void
}

export const BlueprintSectionFields = ({
  position,
  section,
  nameProblem,
  countProblem,
  documents,
  pathIds,
  onChange,
  onRemove,
}: BlueprintSectionFieldsProps) => {
  const id = useId()
  const choices = selectableDocuments(documents, pathIds, section.documentIds)

  const toggle = (toggled: (typeof section.documentIds)[number], checked: boolean) =>
    onChange({
      ...section,
      documentIds: checked
        ? [...section.documentIds, toggled]
        : section.documentIds.filter(documentId => documentId !== toggled),
    })

  return (
    <fieldset className="flex min-w-0 flex-col gap-3 rounded-md border p-3">
      <legend className="px-1 text-sm font-medium">
        {m['mockExamBlueprints.section']({ position })}
      </legend>
      <Field data-invalid={nameProblem !== undefined}>
        <FieldLabel htmlFor={id}>{m['mockExamBlueprints.sectionName']()}</FieldLabel>
        <Input
          id={id}
          aria-required="true"
          aria-invalid={nameProblem !== undefined}
          value={section.name}
          onChange={event => onChange({ ...section, name: event.target.value })}
        />
        {nameProblem !== undefined && <FieldError>{nameProblem}</FieldError>}
      </Field>
      <BlueprintNumberField
        label={m['mockExamBlueprints.questionCount']()}
        value={section.questionCount}
        problem={countProblem}
        onChange={questionCount => onChange({ ...section, questionCount })}
      />
      <span className="text-sm font-medium">{m['mockExamBlueprints.documents']()}</span>
      {choices.length === 0 ? (
        <EmptyMessage title={m['mockExamBlueprints.noDocuments']()} />
      ) : (
        <div className="flex max-h-64 min-w-0 flex-col gap-2 overflow-y-auto rounded-md border p-2">
          {choices.map(document => (
            <Label
              key={document.id}
              className="wrap-anywhere"
            >
              <Checkbox
                checked={section.documentIds.includes(document.id)}
                onCheckedChange={checked => toggle(document.id, checked)}
              />
              {document.title}
            </Label>
          ))}
        </div>
      )}
      <Button
        type="button"
        variant="ghost"
        className="self-start"
        onClick={onRemove}
      >
        {m['mockExamBlueprints.removeSection']()}
      </Button>
    </fieldset>
  )
}
