import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapOffsetPage } from '~backend/database/OffsetPagination.js'
import { withOffsetPageContentAssetAddresses } from '~backend/modules/learning-content/application/ContentAssetAddressesProjection.js'
import { staffPermissionRequired } from '~backend/modules/staff/http/Errors.js'
import { accountReadLimit, limitByUser } from '~backend/runtime/http/RateLimit.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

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
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listKnowledgeChecks(user.id, query)),
        Effect.map(page => mapOffsetPage(page, toKnowledgeCheckSummaryDto)),
        Effect.catchTags({ StaffPermissionMissing: () => staffPermissionRequired }),
      ),
    )
    .handle('ListOralKnowledgeChecks', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listOralKnowledgeChecks(user.id, params.questionId, query)),
        Effect.flatMap(
          withOffsetPageContentAssetAddresses(knowledgeCheckContents, toKnowledgeCheckDto),
        ),
        Effect.catchTags({ StaffPermissionMissing: () => staffPermissionRequired }),
      ),
    ),
)
