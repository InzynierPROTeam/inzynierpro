import type { ManagedOralCategories } from '@inzpro/api-contracts/modules/oral-categories/responses'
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

type CategoryPathSelectProps = {
  paths: ManagedOralCategories['paths']
  pathId: QualificationPathId | undefined
  onChange: (pathId: QualificationPathId) => void
}

export const CategoryPathSelect = ({ paths, pathId, onChange }: CategoryPathSelectProps) => {
  const id = useId()
  const items = paths.map(path => ({ value: path.id, label: path.name }))

  return (
    <Field className="max-w-2xl">
      <FieldLabel htmlFor={id}>{m['oralCategories.path']()}</FieldLabel>
      <Select<QualificationPathId>
        value={pathId ?? null}
        onValueChange={next => next !== null && onChange(next)}
        items={items}
      >
        <SelectTrigger
          id={id}
          className="w-full min-w-0"
        >
          <SelectValue placeholder={m['oralCategories.choosePath']()} />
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
