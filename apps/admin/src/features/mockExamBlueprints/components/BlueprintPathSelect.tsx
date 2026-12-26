import type { ManagedExamBlueprints } from '@inzpro/api-contracts/modules/exam-blueprints/responses'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Field, FieldLabel } from '@inzpro/ui/components/field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@inzpro/ui/components/select'
import { useId } from 'react'
import { m } from '~admin/paraglide/messages.js'

type BlueprintPathSelectProps = {
  paths: ManagedExamBlueprints['paths']
  pathId: QualificationPathId | undefined
  onChange: (pathId: QualificationPathId) => void
}

export const BlueprintPathSelect = ({ paths, pathId, onChange }: BlueprintPathSelectProps) => {
  const id = useId()
  const items = paths.map(path => ({ value: path.id, label: path.name }))

  return (
    <Field>
      <FieldLabel htmlFor={id}>{m['mockExamBlueprints.path']()}</FieldLabel>
      <Select<QualificationPathId>
        value={pathId ?? null}
        onValueChange={next => next !== null && onChange(next)}
        items={items}
      >
        <SelectTrigger
          id={id}
          className="w-full min-w-0"
        >
          <SelectValue placeholder={m['mockExamBlueprints.choosePath']()} />
        </SelectTrigger>
        <SelectContent>
          {items.map(item => (
            <SelectItem
              key={item.value}
              value={item.value}
            >
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}
