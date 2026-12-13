import type { OralStructureChange } from '@inzpro/api-contracts/modules/oral-content/responses'
import { joinWithDivider } from '@inzpro/utils/string'
import { authorName } from '~admin/features/content/utils/labels'
import { formatTime } from '~admin/utils/format-time'

import { structureChangeName } from '../../utils/labels'

type OralStructureRowProps = { change: OralStructureChange }

export const OralStructureRow: React.FC<OralStructureRowProps> = ({ change }) => (
  <li className="flex flex-col gap-1 py-3 text-sm">
    <span className="font-medium">{structureChangeName(change)}</span>
    <span className="text-muted-foreground">
      {joinWithDivider([authorName(change.actorName), formatTime(change.changedAt)], ' · ')}
    </span>
  </li>
)
