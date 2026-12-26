import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { CatalogueQuestionNotFound } from '@inzpro/api-contracts/modules/content-catalogue/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapOffsetPage } from '~backend/runtime/database/OffsetPagination.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'
import { withContentAssetAddresses } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

import * as GetWrittenQuestionQuery from '../application/written/GetWrittenQuestionQuery.js'
import * as GetWrittenRevisionQuery from '../application/written/GetWrittenRevisionQuery.js'
import * as ListWrittenPathChangesQuery from '../application/written/ListWrittenPathChangesQuery.js'
import * as ListWrittenQuestionsQuery from '../application/written/ListWrittenQuestionsQuery.js'
import * as ListWrittenRevisionsQuery from '../application/written/ListWrittenRevisionsQuery.js'
import * as ListWrittenWorkItemsQuery from '../application/written/ListWrittenWorkItemsQuery.js'
import * as CatalogueResponseMapper from './CatalogueResponseMapper.js'
import * as WrittenCatalogueResponseMapper from './WrittenCatalogueResponseMapper.js'

export const layer = HttpApiBuilder.group(ServerApi, 'WrittenCatalogue', handlers =>
  handlers
    .handle('ListWrittenQuestions', ({ query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ListWrittenQuestionsQuery.execute({
            actorId: user.id,
            filter: query,
          }),
        ),
        Effect.map(page =>
          mapOffsetPage(page, WrittenCatalogueResponseMapper.toWrittenQuestionSummaryResponse),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('GetWrittenQuestion', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetWrittenQuestionQuery.execute({
            actorId: user.id,
            questionId: params.questionId,
          }),
        ),
        Effect.map(WrittenCatalogueResponseMapper.toWrittenQuestionDetailsResponse),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          CatalogueQuestionNotFound: () => Effect.fail(new CatalogueQuestionNotFound()),
        }),
      ),
    )
    .handle('ListWrittenRevisions', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ListWrittenRevisionsQuery.execute({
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
    .handle('GetWrittenRevision', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetWrittenRevisionQuery.execute({
            actorId: user.id,
            questionId: params.questionId,
            revisionId: params.revisionId,
          }),
        ),
        Effect.flatMap(
          withContentAssetAddresses(
            revision => [revision.explanation],
            WrittenCatalogueResponseMapper.toWrittenRevisionResponse,
          ),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          CatalogueQuestionNotFound: () => Effect.fail(new CatalogueQuestionNotFound()),
        }),
      ),
    )
    .handle('ListWrittenPathChanges', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ListWrittenPathChangesQuery.execute({
            actorId: user.id,
            questionId: params.questionId,
            page: query,
          }),
        ),
        Effect.map(page =>
          mapOffsetPage(page, WrittenCatalogueResponseMapper.toWrittenPathChangeEntryResponse),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('ListWrittenWorkItems', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ListWrittenWorkItemsQuery.execute({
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
    ),
)
