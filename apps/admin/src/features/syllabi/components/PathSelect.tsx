import type { SyllabusOptions } from '@inzpro/api-contracts/modules/syllabi/responses'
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

import { pathLabel } from '../utils'

type PathSelectProps = {
  options: SyllabusOptions
  pathId: QualificationPathId | undefined
  onChange: (pathId: QualificationPathId) => void
}

export const PathSelect = ({ options, pathId, onChange }: PathSelectProps) => {
  const id = useId()
  const items = options.paths.map(path => ({ value: path.id, label: pathLabel(path, options) }))

  return (
    <Field className="max-w-2xl">
      <FieldLabel htmlFor={id}>{m['syllabi.path']()}</FieldLabel>
      <Select<QualificationPathId>
        value={pathId ?? null}
        onValueChange={next => next !== null && onChange(next)}
        items={items}
      >
        <SelectTrigger
          id={id}
          className="w-full min-w-0"
        >
          <SelectValue placeholder={m['syllabi.choosePath']()} />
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
