import type { SyllabusOptions } from '@inzpro/api-contracts/modules/syllabi/responses'
import { m } from '~admin/paraglide/messages.js'

import type { InterpretationItem } from '../lib/interpretation'
import { PathChoice } from './PathChoice'

type PathsFieldProps = {
  paths: SyllabusOptions['paths']
  selected: InterpretationItem['paths']
  onChange: (selected: InterpretationItem['paths']) => void
}

export const PathsField = ({ paths, selected, onChange }: PathsFieldProps) => (
  <fieldset className="flex min-w-0 flex-col gap-2">
    <legend className="mb-2 text-sm font-medium">
      {m['syllabi.paths']({ count: selected.length })}
    </legend>
    <div className="flex max-h-72 min-w-0 flex-col gap-2 overflow-y-auto rounded-md border p-2">
      {paths.map(path => (
        <PathChoice
          key={path.id}
          path={path}
          selected={selected}
          onChange={onChange}
        />
      ))}
    </div>
  </fieldset>
)
