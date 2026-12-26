import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { ReferenceDocumentNotFound } from '@inzpro/api-contracts/modules/learning-content/errors'
import { PathAccessDenied } from '@inzpro/api-contracts/modules/preparation/errors'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'
import { withPageContentAssetAddresses } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

import * as GetUnitQuestionCountsQuery from '../application/GetUnitQuestionCountsQuery.js'
import * as ListLinkedOralQuestionsQuery from '../application/oral/ListLinkedOralQuestionsQuery.js'
import * as ListLinkedWrittenQuestionsQuery from '../application/written/ListLinkedWrittenQuestionsQuery.js'
import * as LearningContentResponseMapper from './LearningContentResponseMapper.js'

export const layer = HttpApiBuilder.group(ServerApi, 'LinkedQuestions', handlers =>
  handlers
    .handle('GetDocumentQuestionCounts', ({ params, query }) =>
      Effect.flatMap(CurrentUser, user =>
        GetUnitQuestionCountsQuery.execute({
          userId: user.id,
          pathId: params.qualificationPathId,
          code: params.code,
          editionId: Option.fromUndefinedOr(query.editionId),
        }),
      ).pipe(
        Effect.map(units => ({ units })),
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
          ReferenceDocumentNotFound: () => Effect.fail(new ReferenceDocumentNotFound()),
          ReferenceDocumentTextUnavailable: () => Effect.fail(new ReferenceDocumentNotFound()),
        }),
      ),
    )
    .handle('GetLinkedWrittenQuestions', ({ params, query: { address, editionId, ...page } }) =>
      Effect.flatMap(CurrentUser, user =>
        ListLinkedWrittenQuestionsQuery.execute({
          userId: user.id,
          pathId: params.qualificationPathId,
          code: params.code,
          address,
          page,
          editionId: Option.fromUndefinedOr(editionId),
        }),
      ).pipe(
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
          InvalidCursor: () => invalidCursor,
          ReferenceDocumentNotFound: () => Effect.fail(new ReferenceDocumentNotFound()),
          ReferenceDocumentTextUnavailable: () => Effect.fail(new ReferenceDocumentNotFound()),
        }),
      ),
    )
    .handle('GetLinkedOralQuestions', ({ params, query: { address, editionId, ...page } }) =>
      Effect.flatMap(CurrentUser, user =>
        ListLinkedOralQuestionsQuery.execute({
          userId: user.id,
          pathId: params.qualificationPathId,
          code: params.code,
          address,
          page,
          editionId: Option.fromUndefinedOr(editionId),
        }),
      ).pipe(
        Effect.flatMap(
          withPageContentAssetAddresses(
            question => [question.body],
            LearningContentResponseMapper.toLinkedOralQuestionResponse,
          ),
        ),
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
          InvalidCursor: () => invalidCursor,
          ReferenceDocumentNotFound: () => Effect.fail(new ReferenceDocumentNotFound()),
          ReferenceDocumentTextUnavailable: () => Effect.fail(new ReferenceDocumentNotFound()),
        }),
      ),
    ),
)
