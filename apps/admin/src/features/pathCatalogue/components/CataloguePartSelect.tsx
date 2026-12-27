import { Field, FieldLabel } from '@inzpro/ui/components/field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@inzpro/ui/components/select'
import { useId } from 'react'

type CataloguePartSelectProps = {
  label: string
  value: string
  items: ReadonlyArray<{ value: string; label: string }>
  onChange: (value: string) => void
}

export const CataloguePartSelect = ({
  label,
  value,
  items,
  onChange,
}: CataloguePartSelectProps) => {
  const id = useId()

  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select
        value={value}
        onValueChange={next => onChange(next ?? value)}
        items={[...items]}
      >
        <SelectTrigger
          id={id}
          className="w-full min-w-0"
        >
          <SelectValue />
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
