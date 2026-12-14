import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Layer } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapOffsetPage } from '~api/lib/offset-pagination.js'
import { accountReadLimit, limitByUser } from '~api/lib/rate-limit.js'
import { withOffsetPageContentAssetAddresses } from '~api/modules/learning-content/application/content-asset-addresses.service.js'
import { ContentAssetReaderLive } from '~api/modules/learning-content/infrastructure/content-asset.reader.postgres.js'
import { failStaffRead, staffPermissionRequired } from '~api/modules/staff/http/errors.js'
import { StaffReaderLive } from '~api/modules/staff/infrastructure/staff.reader.postgres.js'

import {
  listKnowledgeChecks,
  listOralKnowledgeChecks,
} from '../application/knowledge-check-catalogue.query.js'
import { KnowledgeCheckCatalogueReaderLive } from '../infrastructure/knowledge-check-catalogue.reader.postgres.js'
import { failContentCatalogueRead } from './errors.js'
import {
  knowledgeCheckContents,
  toKnowledgeCheckDto,
  toKnowledgeCheckSummaryDto,
} from './knowledge-check-catalogue.mappers.js'

export const KnowledgeCheckCatalogueLive = HttpApiBuilder.group(
  Api,
  'KnowledgeCheckCatalogue',
  handlers =>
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

export const KnowledgeCheckCatalogueRequestServices = Layer.mergeAll(
  KnowledgeCheckCatalogueReaderLive,
  ContentAssetReaderLive,
  StaffReaderLive,
)
