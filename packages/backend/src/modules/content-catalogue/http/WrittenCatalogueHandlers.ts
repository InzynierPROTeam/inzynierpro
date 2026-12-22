import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapOffsetPage } from '~backend/database/OffsetPagination.js'
import { withContentAssetAddresses } from '~backend/modules/learning-content/application/ContentAssetAddressesProjection.js'
import { staffPermissionRequired } from '~backend/modules/staff/http/Errors.js'
import { accountReadLimit, limitByUser } from '~backend/runtime/http/RateLimit.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import {
  getWrittenQuestion,
  getWrittenRevision,
  listWrittenPathChanges,
  listWrittenQuestions,
  listWrittenRevisions,
  listWrittenWorkItems,
} from '../application/WrittenCatalogueQuery.js'
import { toRevisionSummaryDto, toWorkItemDto } from './CatalogueMappers.js'
import { catalogueQuestionNotFound } from './Errors.js'
import {
  toWrittenPathChangeEntryDto,
  toWrittenQuestionDetailsDto,
  toWrittenQuestionSummaryDto,
  toWrittenRevisionDto,
} from './WrittenCatalogueMappers.js'

export const layer = HttpApiBuilder.group(ServerApi, 'WrittenCatalogue', handlers =>
  handlers
    .handle('ListWrittenQuestions', ({ query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listWrittenQuestions(user.id, query)),
        Effect.map(page => mapOffsetPage(page, toWrittenQuestionSummaryDto)),
        Effect.catchTags({ StaffPermissionMissing: () => staffPermissionRequired }),
      ),
    )
    .handle('GetWrittenQuestion', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => getWrittenQuestion(user.id, params.questionId)),
        Effect.map(toWrittenQuestionDetailsDto),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          UnknownCatalogueQuestion: () => catalogueQuestionNotFound,
        }),
      ),
    )
    .handle('ListWrittenRevisions', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listWrittenRevisions(user.id, params.questionId, query)),
        Effect.map(page => mapOffsetPage(page, toRevisionSummaryDto)),
        Effect.catchTags({ StaffPermissionMissing: () => staffPermissionRequired }),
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
          StaffPermissionMissing: () => staffPermissionRequired,
          UnknownCatalogueQuestion: () => catalogueQuestionNotFound,
        }),
      ),
    )
    .handle('ListWrittenPathChanges', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listWrittenPathChanges(user.id, params.questionId, query)),
        Effect.map(page => mapOffsetPage(page, toWrittenPathChangeEntryDto)),
        Effect.catchTags({ StaffPermissionMissing: () => staffPermissionRequired }),
      ),
    )
    .handle('ListWrittenWorkItems', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listWrittenWorkItems(user.id, params.questionId, query)),
        Effect.map(page => mapOffsetPage(page, toWorkItemDto)),
        Effect.catchTags({ StaffPermissionMissing: () => staffPermissionRequired }),
      ),
    ),
)
