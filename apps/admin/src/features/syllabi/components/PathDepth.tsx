import { knowledgeDepths } from '@inzpro/domain/modules/learning-content/syllabus'
import { SelectField } from '~admin/components/SelectField'

import type { InterpretationItem } from '../lib/interpretation'
import { depthNames, unspecifiedDepth } from '../utils'

type Depth = InterpretationItem['paths'][number]['depth']

type PathDepthProps = {
  name: string
  depth: Depth
  onChange: (depth: Depth) => void
}

const depthChoices: ReadonlyArray<Depth> = [unspecifiedDepth, ...knowledgeDepths]

export const PathDepth = ({ name, depth, onChange }: PathDepthProps) => (
  <SelectField
    label={name}
    value={depth}
    items={depthChoices.map(item => ({ value: item, label: depthNames[item]() }))}
    onChange={onChange}
  />
)
