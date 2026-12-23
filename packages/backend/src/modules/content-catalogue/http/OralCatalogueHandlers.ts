import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapOffsetPage } from '~backend/database/OffsetPagination.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'
import { withContentAssetAddresses } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

import {
  getOralQuestion,
  getOralRevision,
  listOralCategories,
  listOralChambers,
  listOralQuestions,
  listOralRegionalLinks,
  listOralRevisions,
  listOralStructureChanges,
  listOralWorkItems,
} from '../application/OralCatalogueQuery.js'
import { toRevisionSummaryDto, toWorkItemDto } from './CatalogueMappers.js'
import { catalogueQuestionNotFound } from './Errors.js'
import {
  toOralQuestionDetailsDto,
  toOralQuestionSummaryDto,
  toOralRegionalLinkDto,
  toOralRevisionDto,
  toOralStructureChangeDto,
} from './OralCatalogueMappers.js'

export const layer = HttpApiBuilder.group(ServerApi, 'OralCatalogue', handlers =>
  handlers
    .handle('ListOralQuestions', ({ query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => listOralQuestions(user.id, query)),
        Effect.map(page => mapOffsetPage(page, toOralQuestionSummaryDto)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('GetOralQuestion', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => getOralQuestion(user.id, params.questionId)),
        Effect.map(toOralQuestionDetailsDto),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          UnknownCatalogueQuestion: () => catalogueQuestionNotFound,
        }),
      ),
    )
    .handle('ListOralRevisions', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => listOralRevisions(user.id, params.questionId, query)),
        Effect.map(page => mapOffsetPage(page, toRevisionSummaryDto)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('GetOralRevision', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => getOralRevision(user.id, params.questionId, params.revisionId)),
        Effect.flatMap(
          withContentAssetAddresses(
            revision => [revision.body, revision.answer],
            toOralRevisionDto,
          ),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          UnknownCatalogueQuestion: () => catalogueQuestionNotFound,
        }),
      ),
    )
    .handle('ListOralStructureChanges', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => listOralStructureChanges(user.id, params.questionId, query)),
        Effect.map(page => mapOffsetPage(page, toOralStructureChangeDto)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('ListOralWorkItems', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => listOralWorkItems(user.id, params.questionId, query)),
        Effect.map(page => mapOffsetPage(page, toWorkItemDto)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('ListOralRegionalLinks', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => listOralRegionalLinks(user.id, params.questionId, query)),
        Effect.map(page => mapOffsetPage(page, toOralRegionalLinkDto)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('ListOralChambers', ({ query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => listOralChambers(user.id, query)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('ListOralCategories', ({ query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => listOralCategories(user.id, query)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    ),
)
