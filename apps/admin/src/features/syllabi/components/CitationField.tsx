import { readCitation } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { Field, FieldLabel } from '@inzpro/ui/components/field'
import { Input } from '@inzpro/ui/components/input'
import { Option } from 'effect'
import { useId, useState } from 'react'
import { m } from '~admin/paraglide/messages.js'

import { CitationLookup } from './CitationLookup'

type CitationFieldProps = {
  value: string
  onChange: (value: string) => void
}

export const CitationField = ({ value, onChange }: CitationFieldProps) => {
  const id = useId()
  const [entered, setEntered] = useState(value)
  const identifier = Option.getOrUndefined(readCitation(entered))

  return (
    <div className="flex min-w-0 flex-col gap-1">
      <Field>
        <FieldLabel htmlFor={id}>{m['syllabi.citation']()}</FieldLabel>
        <Input
          id={id}
          value={value}
          placeholder={m['syllabi.citationExample']()}
          onChange={event => onChange(event.target.value)}
          onBlur={() => setEntered(value)}
        />
      </Field>
      {identifier && identifier === Option.getOrUndefined(readCitation(value)) && (
        <CitationLookup identifier={identifier} />
      )}
    </div>
  )
}
