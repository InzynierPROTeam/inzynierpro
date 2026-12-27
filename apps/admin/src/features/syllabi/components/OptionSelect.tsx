import { Field, FieldLabel } from '@inzpro/ui/components/field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@inzpro/ui/components/select'
import { useId } from 'react'

type OptionSelectProps<Value extends string> = {
  label: string
  value: Value
  values: ReadonlyArray<Value>
  names: Record<Value, () => string>
  onChange: (value: Value) => void
}

export function OptionSelect<Value extends string>({
  label,
  value,
  values,
  names,
  onChange,
}: OptionSelectProps<Value>) {
  const id = useId()

  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select<Value>
        value={value}
        onValueChange={next => next !== null && onChange(next)}
        items={values.map(item => ({ value: item, label: names[item]() }))}
      >
        <SelectTrigger
          id={id}
          className="w-full min-w-0"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {values.map(item => (
            <SelectItem
              key={item}
              value={item}
            >
              {names[item]()}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}
