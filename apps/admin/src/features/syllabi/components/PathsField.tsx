import type { SyllabusOptions } from '@inzpro/api-contracts/modules/syllabi/responses'
import { CollapsibleCard } from '~admin/components/CollapsibleCard'
import { PathTree } from '~admin/features/content/components/PathTree'
import { m } from '~admin/paraglide/messages.js'

import type { InterpretationItem } from '../lib/interpretation'
import { unspecifiedDepth } from '../utils'
import { PathDepth } from './PathDepth'

type PathsFieldProps = {
  paths: SyllabusOptions['paths']
  selected: InterpretationItem['paths']
  onChange: (selected: InterpretationItem['paths']) => void
}

export const PathsField = ({ paths, selected, onChange }: PathsFieldProps) => {
  const choose = (pathIds: ReadonlyArray<InterpretationItem['paths'][number]['pathId']>) =>
    onChange(
      pathIds.map(
        pathId =>
          selected.find(item => item.pathId === pathId) ?? { pathId, depth: unspecifiedDepth },
      ),
    )

  const changeDepth = (
    pathId: InterpretationItem['paths'][number]['pathId'],
    depth: InterpretationItem['paths'][number]['depth'],
  ) => onChange(selected.map(item => (item.pathId === pathId ? { ...item, depth } : item)))

  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">
        {m['syllabi.paths']({ count: selected.length })}
      </legend>
      <PathTree
        paths={paths}
        value={selected.map(item => item.pathId)}
        onValueChange={choose}
        disabled={false}
      />
      {selected.length > 0 && (
        <CollapsibleCard title={m['syllabi.depthOfPaths']()}>
          {selected.map(chosen => (
            <PathDepth
              key={chosen.pathId}
              name={paths.find(path => path.id === chosen.pathId)?.name ?? chosen.pathId}
              depth={chosen.depth}
              onChange={depth => changeDepth(chosen.pathId, depth)}
            />
          ))}
        </CollapsibleCard>
      )}
    </fieldset>
  )
}
