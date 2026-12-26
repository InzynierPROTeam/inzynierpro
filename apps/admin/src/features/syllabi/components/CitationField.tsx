import { readCitation } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { Input } from '@inzpro/ui/components/input'
import { Label } from '@inzpro/ui/components/label'
import { Option } from 'effect'
import { useState } from 'react'
import { m } from '~admin/paraglide/messages.js'

import { CitationLookup } from './CitationLookup'

type CitationFieldProps = {
  value: string
  onChange: (value: string) => void
}

export const CitationField = ({ value, onChange }: CitationFieldProps) => {
  const [entered, setEntered] = useState(value)
  const identifier = Option.getOrUndefined(readCitation(entered))

  return (
    <div className="flex min-w-0 flex-col gap-1">
      <Label className="flex-col items-start">
        {m['syllabi.citation']()}
        <Input
          value={value}
          placeholder={m['syllabi.citationExample']()}
          onChange={event => onChange(event.target.value)}
          onBlur={() => setEntered(value)}
        />
      </Label>
      {identifier && identifier === Option.getOrUndefined(readCitation(value)) && (
        <CitationLookup identifier={identifier} />
      )}
    </div>
  )
}
