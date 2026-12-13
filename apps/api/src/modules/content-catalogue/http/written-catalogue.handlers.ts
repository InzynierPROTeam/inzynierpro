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
  getWrittenQuestion,
  getWrittenRevision,
  listWrittenPathChanges,
  listWrittenQuestions,
  listWrittenRevisions,
  listWrittenWorkItems,
} from '../application/written-catalogue.query.js'
import { WrittenCatalogueReaderLive } from '../infrastructure/written-catalogue.reader.postgres.js'
import { toRevisionSummaryDto, toWorkItemDto } from './catalogue.mappers.js'
import { catalogueQuestionNotFound, catalogueReadFailures } from './errors.js'
import {
  toWrittenPathChangeEntryDto,
  toWrittenQuestionDetailsDto,
  toWrittenQuestionSummaryDto,
  toWrittenRevisionDto,
} from './written-catalogue.mappers.js'

export const WrittenCatalogueLive = HttpApiBuilder.group(Api, 'WrittenCatalogue', handlers =>
  handlers
    .handle('ListWrittenQuestions', ({ query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listWrittenQuestions(user.id, query)),
        Effect.map(page => mapOffsetPage(page, toWrittenQuestionSummaryDto)),
        Effect.catchTags(catalogueReadFailures),
      ),
    )
    .handle('GetWrittenQuestion', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => getWrittenQuestion(user.id, params.questionId)),
        Effect.map(toWrittenQuestionDetailsDto),
        Effect.catchTags({
          ...catalogueReadFailures,
          UnknownCatalogueQuestion: () => catalogueQuestionNotFound,
        }),
      ),
    )
    .handle('ListWrittenRevisions', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listWrittenRevisions(user.id, params.questionId, query)),
        Effect.map(page => mapOffsetPage(page, toRevisionSummaryDto)),
        Effect.catchTags(catalogueReadFailures),
      ),
    )
    .handle('GetWrittenRevision', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => getWrittenRevision(user.id, params.questionId, params.revisionId)),
        Effect.flatMap(
          withContentAssetAddresses(revision => [revision.explanation], toWrittenRevisionDto),
        ),
        Effect.catchTags({
          ...catalogueReadFailures,
          UnknownCatalogueQuestion: () => catalogueQuestionNotFound,
        }),
      ),
    )
    .handle('ListWrittenPathChanges', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listWrittenPathChanges(user.id, params.questionId, query)),
        Effect.map(page => mapOffsetPage(page, toWrittenPathChangeEntryDto)),
        Effect.catchTags(catalogueReadFailures),
      ),
    )
    .handle('ListWrittenWorkItems', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listWrittenWorkItems(user.id, params.questionId, query)),
        Effect.map(page => mapOffsetPage(page, toWorkItemDto)),
        Effect.catchTags(catalogueReadFailures),
      ),
    ),
)

export const WrittenCatalogueRequestServices = Layer.mergeAll(
  WrittenCatalogueReaderLive,
  ContentAssetReaderLive,
  StaffReaderLive,
)
