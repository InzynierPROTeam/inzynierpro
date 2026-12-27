import { Field, FieldLabel } from '@inzpro/ui/components/field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@inzpro/ui/components/select'
import { useId } from 'react'

type SelectFieldProps<Value extends string> = {
  label: string
  value: Value | undefined
  items: ReadonlyArray<{ value: Value; label: string }>
  placeholder?: string
  className?: string
  onChange: (value: Value) => void
}

export function SelectField<Value extends string>({
  label,
  value,
  items,
  placeholder,
  className,
  onChange,
}: SelectFieldProps<Value>) {
  const id = useId()

  return (
    <Field className={className}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select<Value>
        value={value ?? null}
        onValueChange={next => next !== null && onChange(next)}
        items={[...items]}
      >
        <SelectTrigger
          id={id}
          className="w-full min-w-0"
        >
          <SelectValue placeholder={placeholder} />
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
