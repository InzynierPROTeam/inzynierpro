import type {
  ExamBlueprintOptions,
  ManagedExamBlueprint,
} from '@inzpro/api-contracts/modules/exam-blueprints/responses'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { joinWithDivider } from '@inzpro/utils/string'
import { useState } from 'react'
import { SelectField } from '~admin/components/SelectField'
import { m } from '~admin/paraglide/messages.js'

import { BlueprintPathPreview } from './BlueprintPathPreview'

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
      <SelectField
        label={m['mockExamBlueprints.path']()}
        placeholder={m['mockExamBlueprints.choosePath']()}
        value={pathId}
        items={paths.map(path => ({ value: path.id, label: path.name }))}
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
