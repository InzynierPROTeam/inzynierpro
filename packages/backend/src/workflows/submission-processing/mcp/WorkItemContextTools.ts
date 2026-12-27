import { PageNumber } from '@inzpro/domain/common/pagination'
import { Effect } from 'effect'
import { CurrentStaff } from '~backend/runtime/mcp/CurrentStaff.js'
import {
  contentAccessRefusal,
  refuse,
  reportInfrastructureFailure,
} from '~backend/runtime/mcp/ToolBoundary.js'

import * as GetWorkItemContextQuery from '../application/GetWorkItemContextQuery.js'
import * as WorkItemContextMapper from './WorkItemContextMapper.js'
import { WorkItemContextToolkit } from './WorkItemContextToolkit.js'

const missingWorkItem = 'There is no work item with this id.'

const firstPage = PageNumber.make(1)

export const layer = WorkItemContextToolkit.toLayer({
  read_work_item: ({ workItemId, sourcePage }) =>
    CurrentStaff.use(({ userId }) =>
      GetWorkItemContextQuery.execute({
        actorId: userId,
        itemId: workItemId,
        page: { page: sourcePage ?? firstPage },
      }),
    ).pipe(
      Effect.map(WorkItemContextMapper.toWorkItemContext),
      Effect.catchTags({
        StaffPermissionMissing: () => refuse(contentAccessRefusal),
        WorkItemNotFound: () => refuse(missingWorkItem),
        InfrastructureError: reportInfrastructureFailure,
      }),
    ),
})
