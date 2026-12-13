import { regionalSourceKindValues } from '@inzpro/domain/modules/learning-content/regional-question-link'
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

import { sourceKindNames } from '../../utils/labels'

type SourceKindFieldProps = {
  value: string
  disabled: boolean
  onChange: (value: string) => void
}

export const SourceKindField: React.FC<SourceKindFieldProps> = ({ value, disabled, onChange }) => {
  const id = useId()
  const changeKind = (kind: string | null) => onChange(kind ?? '')

  return (
    <Field>
      <FieldLabel htmlFor={id}>{m['oralContent.sourceKind']()}</FieldLabel>
      <Select
        value={value}
        onValueChange={changeKind}
        disabled={disabled}
      >
        <SelectTrigger
          id={id}
          className="w-full"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="">{m['oralContent.noSource']()}</SelectItem>
          {regionalSourceKindValues.map(kind => (
            <SelectItem
              key={kind}
              value={kind}
            >
              {sourceKindNames[kind]()}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}
