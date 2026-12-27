import type { SyllabusOptions } from '@inzpro/api-contracts/modules/syllabi/responses'
import { knowledgeDepths } from '@inzpro/domain/modules/learning-content/syllabus'
import { Checkbox } from '@inzpro/ui/components/checkbox'
import { Label } from '@inzpro/ui/components/label'
import { SelectField } from '~admin/components/SelectField'
import { m } from '~admin/paraglide/messages.js'

import type { InterpretationItem } from '../lib/interpretation'
import { depthNames, unspecifiedDepth } from '../utils'

type PathChoiceProps = {
  path: SyllabusOptions['paths'][number]
  selected: InterpretationItem['paths']
  onChange: (selected: InterpretationItem['paths']) => void
}

const depthChoices = [unspecifiedDepth, ...knowledgeDepths] as const

export const PathChoice = ({ path, selected, onChange }: PathChoiceProps) => {
  const chosen = selected.find(item => item.pathId === path.id)

  const toggle = (checked: boolean) =>
    onChange(
      checked
        ? [...selected, { pathId: path.id, depth: unspecifiedDepth }]
        : selected.filter(item => item.pathId !== path.id),
    )

  const changeDepth = (depth: (typeof depthChoices)[number]) =>
    onChange(selected.map(item => (item.pathId === path.id ? { ...item, depth } : item)))

  return (
    <div className="flex min-w-0 flex-col gap-1">
      <Label className="wrap-anywhere">
        <Checkbox
          checked={chosen !== undefined}
          onCheckedChange={toggle}
        />
        {path.name}
      </Label>
      {chosen && (
        <SelectField
          label={m['syllabi.depth']()}
          value={chosen.depth}
          items={depthChoices.map(item => ({ value: item, label: depthNames[item]() }))}
          onChange={changeDepth}
        />
      )}
    </div>
  )
}
