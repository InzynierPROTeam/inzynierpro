import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapOffsetPage } from '~backend/runtime/database/OffsetPagination.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'
import { withOffsetPageContentAssetAddresses } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

import * as ListKnowledgeCheckRevisionsQuery from '../application/ListKnowledgeCheckRevisionsQuery.js'
import * as ListKnowledgeChecksQuery from '../application/ListKnowledgeChecksQuery.js'
import * as ListOralKnowledgeChecksQuery from '../application/ListOralKnowledgeChecksQuery.js'
import * as KnowledgeCheckCatalogueResponseMapper from './KnowledgeCheckCatalogueResponseMapper.js'

export const layer = HttpApiBuilder.group(ServerApi, 'KnowledgeCheckCatalogue', handlers =>
  handlers
    .handle('ListKnowledgeChecks', ({ query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ListKnowledgeChecksQuery.execute({
            actorId: user.id,
            filter: query,
          }),
        ),
        Effect.map(page =>
          mapOffsetPage(
            page,
            KnowledgeCheckCatalogueResponseMapper.toKnowledgeCheckSummaryResponse,
          ),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('ListKnowledgeCheckRevisions', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ListKnowledgeCheckRevisionsQuery.execute({
            actorId: user.id,
            check: params,
            page: query,
          }),
        ),
        Effect.flatMap(
          withOffsetPageContentAssetAddresses(
            KnowledgeCheckCatalogueResponseMapper.publishedRevisionContents,
            KnowledgeCheckCatalogueResponseMapper.toPublishedRevisionResponse,
          ),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('ListOralKnowledgeChecks', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ListOralKnowledgeChecksQuery.execute({
            actorId: user.id,
            questionId: params.questionId,
            page: query,
          }),
        ),
        Effect.flatMap(
          withOffsetPageContentAssetAddresses(
            KnowledgeCheckCatalogueResponseMapper.knowledgeCheckContents,
            KnowledgeCheckCatalogueResponseMapper.toKnowledgeCheckResponse,
          ),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    ),
)
