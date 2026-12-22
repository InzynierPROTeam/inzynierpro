import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapOffsetPage } from '~backend/database/OffsetPagination.js'
import { accountReadLimit, limitByUser } from '~backend/runtime/http/RateLimit.js'
import { withOffsetPageContentAssetAddresses } from '~backend/modules/learning-content/application/ContentAssetAddressesProjection.js'
import { failStaffRead, staffPermissionRequired } from '~backend/modules/staff/http/Errors.js'

import {
  listKnowledgeChecks,
  listOralKnowledgeChecks,
} from '../application/KnowledgeCheckCatalogueQuery.js'
import { failContentCatalogueRead } from './Errors.js'
import {
  knowledgeCheckContents,
  toKnowledgeCheckDto,
  toKnowledgeCheckSummaryDto,
} from './KnowledgeCheckCatalogueMappers.js'

export const layer = HttpApiBuilder.group(Api, 'KnowledgeCheckCatalogue', handlers =>
  handlers
    .handle('ListKnowledgeChecks', ({ query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listKnowledgeChecks(user.id, query)),
        Effect.map(page => mapOffsetPage(page, toKnowledgeCheckSummaryDto)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          ContentCatalogueReadError: failContentCatalogueRead,
        }),
      ),
    )
    .handle('ListOralKnowledgeChecks', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listOralKnowledgeChecks(user.id, params.questionId, query)),
        Effect.flatMap(
          withOffsetPageContentAssetAddresses(knowledgeCheckContents, toKnowledgeCheckDto),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          ContentCatalogueReadError: failContentCatalogueRead,
        }),
      ),
    ),
)
