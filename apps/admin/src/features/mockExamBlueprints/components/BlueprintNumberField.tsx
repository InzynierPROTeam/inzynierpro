import { FieldError, Field, FieldLabel } from '@inzpro/ui/components/field'
import { Input } from '@inzpro/ui/components/input'
import { useId } from 'react'

type BlueprintNumberFieldProps = {
  label: string
  value: string
  problem: string | undefined
  onBlur?: () => void
  onChange: (value: string) => void
}

export const BlueprintNumberField = ({
  label,
  value,
  problem,
  onBlur,
  onChange,
}: BlueprintNumberFieldProps) => {
  const id = useId()

  return (
    <Field data-invalid={problem !== undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        inputMode="numeric"
        aria-required="true"
        aria-invalid={problem !== undefined}
        value={value}
        onBlur={onBlur}
        onChange={event => onChange(event.target.value)}
      />
      {problem !== undefined && <FieldError>{problem}</FieldError>}
    </Field>
  )
}
