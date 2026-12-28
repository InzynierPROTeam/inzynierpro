import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import type { DateTime, Option } from 'effect'

import type { ChamberUpdate } from './ChamberUpdate.js'

export type NewChamberUpdateProposal = {
  readonly itemId: WorkItemId
  readonly authorId: UserId
  readonly change: ChamberUpdate
  readonly before: Option.Option<ChamberUpdate>
}

export type ChamberUpdateProposal = {
  readonly itemId: WorkItemId
  readonly authorName: Option.Option<string>
  readonly createdAt: DateTime.Utc
  readonly change: ChamberUpdate
  readonly before: Option.Option<ChamberUpdate>
}
