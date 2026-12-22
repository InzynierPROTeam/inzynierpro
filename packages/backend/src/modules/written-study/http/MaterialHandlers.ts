import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Option } from 'effect'
import type { HttpApiEndpoint } from 'effect/http-api'
import { failStudyRead } from '~backend/modules/learning/http/Errors.js'
import { pathAccessDenied, failPreparationRead } from '~backend/modules/preparation/http/Errors.js'
import { getDocument } from '~backend/modules/written-study/application/DocumentQuery.js'
import { getDocumentQuestions } from '~backend/modules/written-study/application/DocumentQuestionsQuery.js'
import { getDocuments } from '~backend/modules/written-study/application/DocumentsQuery.js'
import { getSessionPreview } from '~backend/modules/written-study/application/SessionPreviewQuery.js'
import { documentNotFound } from '~backend/modules/written-study/http/Errors.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import { accountReadLimit, limitByUser } from '~backend/runtime/http/RateLimit.js'

export const materialHandlers = {
  GetDocuments: ({ query, params }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getDocuments(user.id, params.qualificationPathId, query),
        ),
      ),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
        InvalidCursor: () => invalidCursor,
      }),
    ),
  GetDocument: ({ params }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getDocument(user.id, params.qualificationPathId, params.documentId),
        ),
      ),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
        StudyDocumentNotFound: () => documentNotFound,
      }),
    ),
  GetDocumentQuestions: ({ params, query }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getDocumentQuestions(user.id, params.qualificationPathId, params.documentId, query),
        ),
      ),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
        InvalidCursor: () => invalidCursor,
      }),
    ),
  GetSessionPreview: ({ params, query }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getSessionPreview(
            user.id,
            params.qualificationPathId,
            Option.fromNullishOr(query.documentId),
            Option.fromNullishOr(query.fromDocumentId),
          ),
        ),
      ),
      Effect.map(Option.getOrNull),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
      }),
    ),
} satisfies {
  GetDocuments: HttpApiEndpoint.Handler<
    typeof Api.groups.Study.endpoints.GetDocuments,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.Study.endpoints.GetDocuments>,
    unknown
  >
  GetDocument: HttpApiEndpoint.Handler<
    typeof Api.groups.Study.endpoints.GetDocument,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.Study.endpoints.GetDocument>,
    unknown
  >
  GetDocumentQuestions: HttpApiEndpoint.Handler<
    typeof Api.groups.Study.endpoints.GetDocumentQuestions,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.Study.endpoints.GetDocumentQuestions>,
    unknown
  >
  GetSessionPreview: HttpApiEndpoint.Handler<
    typeof Api.groups.Study.endpoints.GetSessionPreview,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.Study.endpoints.GetSessionPreview>,
    unknown
  >
}
