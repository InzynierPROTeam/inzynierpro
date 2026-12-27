import { FieldError } from '@inzpro/ui/components/field'
import { Input } from '@inzpro/ui/components/input'
import { Label } from '@inzpro/ui/components/label'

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
}: BlueprintNumberFieldProps) => (
  <Label className="flex-col items-start">
    {label}
    <Input
      inputMode="numeric"
      aria-required="true"
      aria-invalid={problem !== undefined}
      value={value}
      onBlur={onBlur}
      onChange={event => onChange(event.target.value)}
    />
    {problem !== undefined && <FieldError>{problem}</FieldError>}
  </Label>
)
