import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { PathAccessDenied } from '@inzpro/api-contracts/modules/preparation/errors'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import {
  getDocumentQuestionCounts,
  getLinkedOralQuestions,
  getLinkedWrittenQuestions,
} from '~backend/modules/learning-content/application/LinkedQuestionsQuery.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'
import { withPageContentAssetAddresses } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

import { referenceDocumentNotFound } from './Errors.js'
import { toLinkedOralQuestionDto } from './Mappers.js'

export const layer = HttpApiBuilder.group(ServerApi, 'LinkedQuestions', handlers =>
  handlers
    .handle('GetDocumentQuestionCounts', ({ params, query }) =>
      Effect.flatMap(CurrentUser, user =>
        getDocumentQuestionCounts(
          user.id,
          params.qualificationPathId,
          params.code,
          Option.fromUndefinedOr(query.editionId),
        ),
      ).pipe(
        Effect.map(units => ({ units })),
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
          ReferenceDocumentNotFound: () => referenceDocumentNotFound,
          ReferenceDocumentTextUnavailable: () => referenceDocumentNotFound,
        }),
      ),
    )
    .handle('GetLinkedWrittenQuestions', ({ params, query: { address, editionId, ...page } }) =>
      Effect.flatMap(CurrentUser, user =>
        getLinkedWrittenQuestions(
          user.id,
          params.qualificationPathId,
          params.code,
          address,
          page,
          Option.fromUndefinedOr(editionId),
        ),
      ).pipe(
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
          InvalidCursor: () => invalidCursor,
          ReferenceDocumentNotFound: () => referenceDocumentNotFound,
          ReferenceDocumentTextUnavailable: () => referenceDocumentNotFound,
        }),
      ),
    )
    .handle('GetLinkedOralQuestions', ({ params, query: { address, editionId, ...page } }) =>
      Effect.flatMap(CurrentUser, user =>
        getLinkedOralQuestions(
          user.id,
          params.qualificationPathId,
          params.code,
          address,
          page,
          Option.fromUndefinedOr(editionId),
        ),
      ).pipe(
        Effect.flatMap(
          withPageContentAssetAddresses(question => [question.body], toLinkedOralQuestionDto),
        ),
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
          InvalidCursor: () => invalidCursor,
          ReferenceDocumentNotFound: () => referenceDocumentNotFound,
          ReferenceDocumentTextUnavailable: () => referenceDocumentNotFound,
        }),
      ),
    ),
)
