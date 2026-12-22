import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Option } from 'effect'
import type { HttpApiEndpoint } from 'effect/http-api'
import { pathAccessDenied } from '~backend/modules/preparation/http/Errors.js'
import { getDocument } from '~backend/modules/written-study/application/DocumentQuery.js'
import { getDocumentQuestions } from '~backend/modules/written-study/application/DocumentQuestionsQuery.js'
import { getDocuments } from '~backend/modules/written-study/application/DocumentsQuery.js'
import { getSessionPreview } from '~backend/modules/written-study/application/SessionPreviewQuery.js'
import { documentNotFound } from '~backend/modules/written-study/http/Errors.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import type { ServerApi } from '~backend/runtime/http/ServerApi.js'

export const materialHandlers = {
  GetDocuments: ({ query, params }) =>
    Effect.flatMap(CurrentUser, user =>
      getDocuments(user.id, params.qualificationPathId, query),
    ).pipe(
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        InvalidCursor: () => invalidCursor,
      }),
    ),
  GetDocument: ({ params }) =>
    Effect.flatMap(CurrentUser, user =>
      getDocument(user.id, params.qualificationPathId, params.documentId),
    ).pipe(
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        StudyDocumentNotFound: () => documentNotFound,
      }),
    ),
  GetDocumentQuestions: ({ params, query }) =>
    Effect.flatMap(CurrentUser, user =>
      getDocumentQuestions(user.id, params.qualificationPathId, params.documentId, query),
    ).pipe(
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        InvalidCursor: () => invalidCursor,
      }),
    ),
  GetSessionPreview: ({ params, query }) =>
    Effect.flatMap(CurrentUser, user =>
      getSessionPreview(
        user.id,
        params.qualificationPathId,
        Option.fromNullishOr(query.documentId),
        Option.fromNullishOr(query.fromDocumentId),
      ),
    ).pipe(
      Effect.map(Option.getOrNull),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
} satisfies {
  GetDocuments: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.Study.endpoints.GetDocuments,
    HttpApiEndpoint.MiddlewareError<typeof ServerApi.groups.Study.endpoints.GetDocuments>,
    unknown
  >
  GetDocument: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.Study.endpoints.GetDocument,
    HttpApiEndpoint.MiddlewareError<typeof ServerApi.groups.Study.endpoints.GetDocument>,
    unknown
  >
  GetDocumentQuestions: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.Study.endpoints.GetDocumentQuestions,
    HttpApiEndpoint.MiddlewareError<typeof ServerApi.groups.Study.endpoints.GetDocumentQuestions>,
    unknown
  >
  GetSessionPreview: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.Study.endpoints.GetSessionPreview,
    HttpApiEndpoint.MiddlewareError<typeof ServerApi.groups.Study.endpoints.GetSessionPreview>,
    unknown
  >
}
