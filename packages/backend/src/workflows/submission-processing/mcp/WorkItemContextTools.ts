import { PageNumber } from '@inzpro/domain/common/pagination'
import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import { Effect } from 'effect'
import { CurrentStaff } from '~backend/runtime/mcp/CurrentStaff.js'
import { refuse, reportInfrastructureFailure } from '~backend/runtime/mcp/ToolBoundary.js'

import * as GetWorkItemContextQuery from '../application/GetWorkItemContextQuery.js'
import * as WorkItemContextMapper from './WorkItemContextMapper.js'
import { WorkItemContextToolkit } from './WorkItemContextToolkit.js'

export const permissionRefusal = `This account does not have the ${workItemsHandlePermission} permission.`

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
        StaffPermissionMissing: () => refuse(permissionRefusal),
        WorkItemNotFound: () => refuse(missingWorkItem),
        InfrastructureError: reportInfrastructureFailure,
      }),
    ),
})
