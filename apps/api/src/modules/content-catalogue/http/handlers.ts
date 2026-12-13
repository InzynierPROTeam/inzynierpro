import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Layer } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapOffsetPage } from '~api/lib/offset-pagination.js'
import { accountReadLimit, limitByUser } from '~api/lib/rate-limit.js'
import { withContentAssetAddresses } from '~api/modules/learning-content/application/content-asset-addresses.service.js'
import { ContentAssetReaderLive } from '~api/modules/learning-content/infrastructure/content-asset.reader.postgres.js'
import { failStaffRead, staffPermissionRequired } from '~api/modules/staff/http/errors.js'
import { StaffReaderLive } from '~api/modules/staff/infrastructure/staff.reader.postgres.js'

import {
  getWrittenQuestion,
  getWrittenRevision,
  listContentDocuments,
  listContentPaths,
  listQuestionPathChanges,
  listQuestionWorkItems,
  listWrittenQuestions,
  listWrittenRevisions,
} from '../application/content-catalogue.query.js'
import { ContentCatalogueReaderLive } from '../infrastructure/content-catalogue.reader.postgres.js'
import { catalogueQuestionNotFound, failContentCatalogueRead } from './errors.js'
import {
  toPathChangeEntryDto,
  toQuestionDetailsDto,
  toQuestionSummaryDto,
  toQuestionWorkItemDto,
  toRevisionDto,
  toRevisionSummaryDto,
} from './mappers.js'

const readFailures = {
  StaffPermissionMissing: () => staffPermissionRequired,
  StaffReadError: failStaffRead,
  ContentCatalogueReadError: failContentCatalogueRead,
}

export const ContentCatalogueLive = HttpApiBuilder.group(Api, 'ContentCatalogue', handlers =>
  handlers
    .handle('ListWrittenQuestions', ({ query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listWrittenQuestions(user.id, query)),
        Effect.map(page => mapOffsetPage(page, toQuestionSummaryDto)),
        Effect.catchTags(readFailures),
      ),
    )
    .handle('GetWrittenQuestion', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => getWrittenQuestion(user.id, params.questionId)),
        Effect.map(toQuestionDetailsDto),
        Effect.catchTags({
          ...readFailures,
          UnknownCatalogueQuestion: () => catalogueQuestionNotFound,
        }),
      ),
    )
    .handle('ListWrittenRevisions', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listWrittenRevisions(user.id, params.questionId, query)),
        Effect.map(page => mapOffsetPage(page, toRevisionSummaryDto)),
        Effect.catchTags(readFailures),
      ),
    )
    .handle('GetWrittenRevision', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => getWrittenRevision(user.id, params.questionId, params.revisionId)),
        Effect.flatMap(
          withContentAssetAddresses(revision => [revision.explanation], toRevisionDto),
        ),
        Effect.catchTags({
          ...readFailures,
          UnknownCatalogueQuestion: () => catalogueQuestionNotFound,
        }),
      ),
    )
    .handle('ListQuestionPathChanges', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listQuestionPathChanges(user.id, params.questionId, query)),
        Effect.map(page => mapOffsetPage(page, toPathChangeEntryDto)),
        Effect.catchTags(readFailures),
      ),
    )
    .handle('ListQuestionWorkItems', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listQuestionWorkItems(user.id, params.questionId, query)),
        Effect.map(page => mapOffsetPage(page, toQuestionWorkItemDto)),
        Effect.catchTags(readFailures),
      ),
    )
    .handle('ListContentDocuments', ({ query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listContentDocuments(user.id, query)),
        Effect.catchTags(readFailures),
      ),
    )
    .handle('ListContentPaths', ({ query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listContentPaths(user.id, query)),
        Effect.catchTags(readFailures),
      ),
    ),
)

export const ContentCatalogueRequestServices = Layer.mergeAll(
  ContentCatalogueReaderLive,
  ContentAssetReaderLive,
  StaffReaderLive,
)
