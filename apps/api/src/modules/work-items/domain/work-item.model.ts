import type { Uuid } from '@inzpro/domain/common/id'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  WorkKind,
  WorkSourceCount,
  WorkPriority,
  WorkStatus,
  WorkItemId,
} from '@inzpro/domain/modules/work-items/work-item'
import type { DateTime, Option } from 'effect'

export type Item = {
  id: WorkItemId
  title: Option.Option<string>
  description: string
  kind: WorkKind
  status: WorkStatus
  priority: WorkPriority
  assigneeId: Option.Option<UserId>
  assigneeName: Option.Option<string>
  needsReassignment: boolean
  submissionCount: WorkSourceCount
  createdAt: DateTime.Utc
  updatedAt: DateTime.Utc
  previousId: Option.Option<WorkItemId>
  resolvingRevisionId: Option.Option<Uuid>
  mergedInto: Option.Option<WorkItemId>
}
