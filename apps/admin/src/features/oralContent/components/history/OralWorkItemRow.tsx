import type { QuestionWorkItem } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import { Badge } from '@inzpro/ui/components/badge'
import { joinWithDivider } from '@inzpro/utils/string'
import { label } from '~admin/features/work/utils'
import { formatTime } from '~admin/utils/format-time'

import { OralWorkItemName } from './OralWorkItemName'

type OralWorkItemRowProps = { item: QuestionWorkItem }

export const OralWorkItemRow: React.FC<OralWorkItemRowProps> = ({ item }) => (
  <li className="flex flex-col gap-1 py-3 text-sm">
    <div className="flex flex-wrap items-center gap-2">
      <OralWorkItemName item={item} />
      <Badge variant="outline">{label(item.status)}</Badge>
    </div>
    <span className="text-muted-foreground">
      {joinWithDivider([label(item.priority), formatTime(item.createdAt)], ' · ')}
    </span>
  </li>
)
