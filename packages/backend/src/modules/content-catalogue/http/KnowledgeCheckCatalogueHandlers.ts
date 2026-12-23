import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapOffsetPage } from '~backend/database/OffsetPagination.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'
import { withOffsetPageContentAssetAddresses } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

import {
  listKnowledgeChecks,
  listOralKnowledgeChecks,
} from '../application/KnowledgeCheckCatalogueQuery.js'
import {
  knowledgeCheckContents,
  toKnowledgeCheckDto,
  toKnowledgeCheckSummaryDto,
} from './KnowledgeCheckCatalogueMappers.js'

export const layer = HttpApiBuilder.group(ServerApi, 'KnowledgeCheckCatalogue', handlers =>
  handlers
    .handle('ListKnowledgeChecks', ({ query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => listKnowledgeChecks(user.id, query)),
        Effect.map(page => mapOffsetPage(page, toKnowledgeCheckSummaryDto)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('ListOralKnowledgeChecks', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => listOralKnowledgeChecks(user.id, params.questionId, query)),
        Effect.flatMap(
          withOffsetPageContentAssetAddresses(knowledgeCheckContents, toKnowledgeCheckDto),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    ),
)
