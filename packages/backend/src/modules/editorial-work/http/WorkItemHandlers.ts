import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { WorkConflict } from '@inzpro/api-contracts/modules/work-items/errors'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapOffsetPage } from '~backend/runtime/database/OffsetPagination.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'
import { withOffsetPageContentAssetAddresses } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

import * as SearchCatalogueQuery from '../application/SearchCatalogueQuery.js'
import * as AddWorkNoteCommand from '../application/work-items/AddWorkNoteCommand.js'
import * as AssignWorkItemCommand from '../application/work-items/AssignWorkItemCommand.js'
import * as CreateTaskCommand from '../application/work-items/CreateTaskCommand.js'
import * as GetChamberDataCheckQuery from '../application/work-items/GetChamberDataCheckQuery.js'
import * as GetWorkCountsQuery from '../application/work-items/GetWorkCountsQuery.js'
import * as GetWorkItemQuery from '../application/work-items/GetWorkItemQuery.js'
import * as ListWorkAssigneesQuery from '../application/work-items/ListWorkAssigneesQuery.js'
import * as ListWorkHistoryQuery from '../application/work-items/ListWorkHistoryQuery.js'
import * as ListWorkItemsQuery from '../application/work-items/ListWorkItemsQuery.js'
import * as ListWorkPathsQuery from '../application/work-items/ListWorkPathsQuery.js'
import * as ListWorkTargetsQuery from '../application/work-items/ListWorkTargetsQuery.js'
import * as PrioritizeWorkItemCommand from '../application/work-items/PrioritizeWorkItemCommand.js'
import * as SharedPreviewResponseMapper from './SharedPreviewResponseMapper.js'
import * as WorkItemResponseMapper from './WorkItemResponseMapper.js'

export const layer = HttpApiBuilder.group(ServerApi, 'WorkItems', handlers =>
  handlers
    .handle('ListWorkItems', ({ query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => ListWorkItemsQuery.execute({ actorId: user.id, filter: query })),
        Effect.map(page => mapOffsetPage(page, WorkItemResponseMapper.toResponse)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('GetWorkItem', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => GetWorkItemQuery.execute({ actorId: user.id, itemId: params.id })),
        Effect.map(WorkItemResponseMapper.toResponse),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          WorkItemNotFound: () => Effect.fail(new WorkConflict()),
        }),
      ),
    )
    .handle('GetChamberDataCheck', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetChamberDataCheckQuery.execute({ actorId: user.id, itemId: params.id }),
        ),
        Effect.map(WorkItemResponseMapper.toChamberDataCheckResponse),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          WorkItemNotFound: () => Effect.fail(new WorkConflict()),
        }),
      ),
    )
    .handle('GetWorkCounts', () =>
      CurrentUser.pipe(
        Effect.flatMap(user => GetWorkCountsQuery.execute(user.id)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('ListWorkAssignees', ({ query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => ListWorkAssigneesQuery.execute({ actorId: user.id, filter: query })),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('ListWorkPaths', ({ query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => ListWorkPathsQuery.execute({ actorId: user.id, filter: query })),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('ListWorkTargets', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ListWorkTargetsQuery.execute({ actorId: user.id, itemId: params.id, filter: query }),
        ),
        Effect.flatMap(
          withOffsetPageContentAssetAddresses(
            SharedPreviewResponseMapper.previewContents,
            WorkItemResponseMapper.toWorkTargetResponse,
          ),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('ListWorkHistory', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ListWorkHistoryQuery.execute({ actorId: user.id, itemId: params.id, page: query }),
        ),
        Effect.map(page => mapOffsetPage(page, WorkItemResponseMapper.toHistoryEntryResponse)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('SearchCatalogue', ({ query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => SearchCatalogueQuery.execute({ actorId: user.id, filter: query })),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('AssignWork', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          AssignWorkItemCommand.execute({
            actorId: user.id,
            itemId: params.id,
            assigneeId: Option.fromNullOr(payload.assigneeId),
          }),
        ),
        Effect.as({ id: params.id }),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          WorkItemNotFound: () => Effect.fail(new WorkConflict()),
          WorkChangeRefused: () => Effect.fail(new WorkConflict()),
        }),
      ),
    )
    .handle('PrioritizeWork', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          PrioritizeWorkItemCommand.execute({ actorId: user.id, itemId: params.id, ...payload }),
        ),
        Effect.as({ id: params.id }),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          WorkItemNotFound: () => Effect.fail(new WorkConflict()),
          WorkChangeRefused: () => Effect.fail(new WorkConflict()),
        }),
      ),
    )
    .handle('NoteWork', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          AddWorkNoteCommand.execute({ actorId: user.id, itemId: params.id, ...payload }),
        ),
        Effect.as({ id: params.id }),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          WorkItemNotFound: () => Effect.fail(new WorkConflict()),
          WorkChangeRefused: () => Effect.fail(new WorkConflict()),
        }),
      ),
    )
    .handle('CreateTask', ({ payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => CreateTaskCommand.execute({ actorId: user.id, ...payload })),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          WorkChangeRefused: () => Effect.fail(new WorkConflict()),
        }),
      ),
    ),
)
