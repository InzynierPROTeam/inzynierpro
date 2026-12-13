import { Field, FieldError, FieldLabel } from '@inzpro/ui/components/field'
import { Input } from '@inzpro/ui/components/input'
import { useId } from 'react'
import { m } from '~admin/paraglide/messages.js'

type RecalledSourceFieldProps = {
  value: string
  errors: Array<{ message?: string } | undefined>
  invalid: boolean
  disabled: boolean
  onChange: (value: string) => void
}

export const RecalledSourceField: React.FC<RecalledSourceFieldProps> = ({
  value,
  errors,
  invalid,
  disabled,
  onChange,
}) => {
  const id = useId()

  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor={id}>{m['oralContent.sourceId']()}</FieldLabel>
      <Input
        id={id}
        value={value}
        disabled={disabled}
        onChange={event => onChange(event.target.value)}
      />
      {invalid && <FieldError errors={errors} />}
    </Field>
  )
}
