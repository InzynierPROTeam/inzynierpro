import { Field, FieldError, FieldLabel } from '@inzpro/ui/components/field'
import { Input } from '@inzpro/ui/components/input'
import { useId } from 'react'

type TextInputFieldProps = {
  label: string
  value: string
  type?: React.HTMLInputTypeAttribute
  problem: string | undefined
  optional?: boolean
  onBlur: VoidFunction
  onChange: (value: string) => void
}

export const TextInputField = ({
  label,
  value,
  type,
  problem,
  optional,
  onBlur,
  onChange,
}: TextInputFieldProps) => {
  const id = useId()

  return (
    <Field data-invalid={problem !== undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        type={type}
        aria-required={!optional}
        aria-invalid={problem !== undefined}
        value={value}
        onBlur={onBlur}
        onChange={event => onChange(event.target.value)}
      />
      {problem !== undefined && <FieldError>{problem}</FieldError>}
    </Field>
  )
}
