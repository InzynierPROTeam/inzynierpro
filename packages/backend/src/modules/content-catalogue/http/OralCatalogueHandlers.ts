import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { CatalogueQuestionNotFound } from '@inzpro/api-contracts/modules/content-catalogue/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapOffsetPage } from '~backend/runtime/database/OffsetPagination.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'
import { withContentAssetAddresses } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

import * as GetOralQuestionQuery from '../application/oral/GetOralQuestionQuery.js'
import * as GetOralRevisionQuery from '../application/oral/GetOralRevisionQuery.js'
import * as ListOralCategoriesQuery from '../application/oral/ListOralCategoriesQuery.js'
import * as ListOralChambersQuery from '../application/oral/ListOralChambersQuery.js'
import * as ListOralQuestionsQuery from '../application/oral/ListOralQuestionsQuery.js'
import * as ListOralRegionalLinksQuery from '../application/oral/ListOralRegionalLinksQuery.js'
import * as ListOralRevisionsQuery from '../application/oral/ListOralRevisionsQuery.js'
import * as ListOralStructureChangesQuery from '../application/oral/ListOralStructureChangesQuery.js'
import * as ListOralWorkItemsQuery from '../application/oral/ListOralWorkItemsQuery.js'
import * as CatalogueResponseMapper from './CatalogueResponseMapper.js'
import * as OralCatalogueResponseMapper from './OralCatalogueResponseMapper.js'

export const layer = HttpApiBuilder.group(ServerApi, 'OralCatalogue', handlers =>
  handlers
    .handle('ListOralQuestions', ({ query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => ListOralQuestionsQuery.execute({ actorId: user.id, filter: query })),
        Effect.map(page =>
          mapOffsetPage(page, OralCatalogueResponseMapper.toOralQuestionSummaryResponse),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('GetOralQuestion', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetOralQuestionQuery.execute({
            actorId: user.id,
            questionId: params.questionId,
          }),
        ),
        Effect.map(OralCatalogueResponseMapper.toOralQuestionDetailsResponse),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          CatalogueQuestionNotFound: () => Effect.fail(new CatalogueQuestionNotFound()),
        }),
      ),
    )
    .handle('ListOralRevisions', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ListOralRevisionsQuery.execute({
            actorId: user.id,
            questionId: params.questionId,
            page: query,
          }),
        ),
        Effect.map(page => mapOffsetPage(page, CatalogueResponseMapper.toRevisionSummaryResponse)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('GetOralRevision', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetOralRevisionQuery.execute({
            actorId: user.id,
            questionId: params.questionId,
            revisionId: params.revisionId,
          }),
        ),
        Effect.flatMap(
          withContentAssetAddresses(
            revision => [revision.body, revision.answer, ...Option.toArray(revision.expansion)],
            OralCatalogueResponseMapper.toOralRevisionResponse,
          ),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          CatalogueQuestionNotFound: () => Effect.fail(new CatalogueQuestionNotFound()),
        }),
      ),
    )
    .handle('ListOralStructureChanges', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ListOralStructureChangesQuery.execute({
            actorId: user.id,
            questionId: params.questionId,
            page: query,
          }),
        ),
        Effect.map(page =>
          mapOffsetPage(page, OralCatalogueResponseMapper.toOralStructureChangeResponse),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('ListOralWorkItems', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ListOralWorkItemsQuery.execute({
            actorId: user.id,
            questionId: params.questionId,
            page: query,
          }),
        ),
        Effect.map(page => mapOffsetPage(page, CatalogueResponseMapper.toWorkItemResponse)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('ListOralRegionalLinks', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ListOralRegionalLinksQuery.execute({
            actorId: user.id,
            questionId: params.questionId,
            page: query,
          }),
        ),
        Effect.map(page =>
          mapOffsetPage(page, OralCatalogueResponseMapper.toOralRegionalLinkResponse),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('ListOralChambers', ({ query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => ListOralChambersQuery.execute({ actorId: user.id, filter: query })),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('ListOralCategories', ({ query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ListOralCategoriesQuery.execute({
            actorId: user.id,
            filter: query,
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    ),
)
