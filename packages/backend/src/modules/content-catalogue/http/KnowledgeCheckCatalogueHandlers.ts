import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapOffsetPage } from '~api/lib/offset-pagination.js'
import { accountReadLimit, limitByUser } from '~api/lib/rate-limit.js'
import { withOffsetPageContentAssetAddresses } from '~api/modules/learning-content/application/content-asset-addresses.projection.js'
import { failStaffRead, staffPermissionRequired } from '~api/modules/staff/http/errors.js'

import {
  listKnowledgeChecks,
  listOralKnowledgeChecks,
} from '../application/knowledge-check-catalogue.query.js'
import { failContentCatalogueRead } from './errors.js'
import {
  knowledgeCheckContents,
  toKnowledgeCheckDto,
  toKnowledgeCheckSummaryDto,
} from './knowledge-check-catalogue.mappers.js'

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
