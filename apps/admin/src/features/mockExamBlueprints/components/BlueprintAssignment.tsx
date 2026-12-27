import type {
  ExamBlueprintOptions,
  ManagedExamBlueprint,
} from '@inzpro/api-contracts/modules/exam-blueprints/responses'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { joinWithDivider } from '@inzpro/utils/string'
import { useState } from 'react'
import { m } from '~admin/paraglide/messages.js'

import { BlueprintPathPreview } from './BlueprintPathPreview'
import { BlueprintPathSelect } from './BlueprintPathSelect'

type BlueprintAssignmentProps = {
  blueprint: ManagedExamBlueprint
  paths: ExamBlueprintOptions['paths']
}

export const BlueprintAssignment = ({ blueprint, paths }: BlueprintAssignmentProps) => {
  const [pathId, setPathId] = useState<QualificationPathId>()
  const assigned = paths.filter(path => blueprint.pathIds.includes(path.id))

  return (
    <div className="flex w-full max-w-2xl min-w-0 flex-col gap-3">
      <h2 className="text-lg font-medium">{m['mockExamBlueprints.paths']()}</h2>
      <p className="text-muted-foreground text-sm wrap-anywhere">
        {assigned.length === 0
          ? m['mockExamBlueprints.unassigned']()
          : joinWithDivider(assigned.map(({ name }) => name))}
      </p>
      <BlueprintPathSelect
        paths={paths}
        pathId={pathId}
        onChange={setPathId}
      />
      {pathId !== undefined && (
        <BlueprintPathPreview
          blueprintId={blueprint.id}
          pathId={pathId}
          assigned={blueprint.pathIds.includes(pathId)}
        />
      )}
    </div>
  )
}
