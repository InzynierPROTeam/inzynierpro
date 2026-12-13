import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Layer } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapOffsetPage } from '~api/lib/offset-pagination.js'
import { accountReadLimit, limitByUser } from '~api/lib/rate-limit.js'
import { withContentAssetAddresses } from '~api/modules/learning-content/application/content-asset-addresses.service.js'
import { ContentAssetReaderLive } from '~api/modules/learning-content/infrastructure/content-asset.reader.postgres.js'
import { StaffReaderLive } from '~api/modules/staff/infrastructure/staff.reader.postgres.js'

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
} from '../application/oral-catalogue.query.js'
import { OralCatalogueReaderLive } from '../infrastructure/oral-catalogue.reader.postgres.js'
import { toRevisionSummaryDto, toWorkItemDto } from './catalogue.mappers.js'
import { catalogueQuestionNotFound, catalogueReadFailures } from './errors.js'
import {
  toOralQuestionDetailsDto,
  toOralQuestionSummaryDto,
  toOralRegionalLinkDto,
  toOralRevisionDto,
  toOralStructureChangeDto,
} from './oral-catalogue.mappers.js'

export const OralCatalogueLive = HttpApiBuilder.group(Api, 'OralCatalogue', handlers =>
  handlers
    .handle('ListOralQuestions', ({ query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listOralQuestions(user.id, query)),
        Effect.map(page => mapOffsetPage(page, toOralQuestionSummaryDto)),
        Effect.catchTags(catalogueReadFailures),
      ),
    )
    .handle('GetOralQuestion', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => getOralQuestion(user.id, params.questionId)),
        Effect.map(toOralQuestionDetailsDto),
        Effect.catchTags({
          ...catalogueReadFailures,
          UnknownCatalogueQuestion: () => catalogueQuestionNotFound,
        }),
      ),
    )
    .handle('ListOralRevisions', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listOralRevisions(user.id, params.questionId, query)),
        Effect.map(page => mapOffsetPage(page, toRevisionSummaryDto)),
        Effect.catchTags(catalogueReadFailures),
      ),
    )
    .handle('GetOralRevision', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => getOralRevision(user.id, params.questionId, params.revisionId)),
        Effect.flatMap(
          withContentAssetAddresses(
            revision => [revision.body, revision.answer],
            toOralRevisionDto,
          ),
        ),
        Effect.catchTags({
          ...catalogueReadFailures,
          UnknownCatalogueQuestion: () => catalogueQuestionNotFound,
        }),
      ),
    )
    .handle('ListOralStructureChanges', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listOralStructureChanges(user.id, params.questionId, query)),
        Effect.map(page => mapOffsetPage(page, toOralStructureChangeDto)),
        Effect.catchTags(catalogueReadFailures),
      ),
    )
    .handle('ListOralWorkItems', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listOralWorkItems(user.id, params.questionId, query)),
        Effect.map(page => mapOffsetPage(page, toWorkItemDto)),
        Effect.catchTags(catalogueReadFailures),
      ),
    )
    .handle('ListOralRegionalLinks', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listOralRegionalLinks(user.id, params.questionId, query)),
        Effect.map(page => mapOffsetPage(page, toOralRegionalLinkDto)),
        Effect.catchTags(catalogueReadFailures),
      ),
    )
    .handle('ListOralChambers', ({ query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listOralChambers(user.id, query)),
        Effect.catchTags(catalogueReadFailures),
      ),
    )
    .handle('ListOralCategories', ({ query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listOralCategories(user.id, query)),
        Effect.catchTags(catalogueReadFailures),
      ),
    ),
)

export const OralCatalogueRequestServices = Layer.mergeAll(
  OralCatalogueReaderLive,
  ContentAssetReaderLive,
  StaffReaderLive,
)
