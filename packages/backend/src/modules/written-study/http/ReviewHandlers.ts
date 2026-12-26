import { StaleSessionPreview } from '@inzpro/api-contracts/modules/learning/errors'
import { Effect, Option } from 'effect'
import type { GroupHandlers } from '~backend/runtime/http/GroupHandlers.js'

import * as GetReviewPreviewQuery from '../application/GetReviewPreviewQuery.js'
import * as StartReviewSessionCommand from '../application/StartReviewSessionCommand.js'
import {
  pathAccessDenied,
  documentNotFound,
  studySessionAlreadyStarted,
} from './StudyHandlerErrors.js'
import * as StudyRequestMapper from './StudyRequestMapper.js'
import * as WrittenStudyResponseMapper from './WrittenStudyResponseMapper.js'

export const handlers = {
  GetReviewPreview: ({ params, query }) =>
    StudyRequestMapper.pathKey(params).pipe(
      Effect.flatMap(key =>
        GetReviewPreviewQuery.execute({
          ...key,
          documentId: Option.fromNullishOr(query.documentId),
        }),
      ),
      Effect.map(found =>
        Option.getOrNull(Option.map(found, WrittenStudyResponseMapper.toReviewPreviewResponse)),
      ),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
  StartReviewSession: ({ params, payload }) =>
    StudyRequestMapper.pathKey(params).pipe(
      Effect.flatMap(key =>
        StartReviewSessionCommand.execute({
          ...key,
          documentId: Option.fromNullishOr(payload.documentId),
          questionCount: payload.questionCount,
        }).pipe(Effect.map(WrittenStudyResponseMapper.toSessionResponse)),
      ),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        StudyDocumentNotFound: () => documentNotFound,
        StaleSessionScope: () => Effect.fail(new StaleSessionPreview()),
        UnfinishedSessionExists: studySessionAlreadyStarted,
      }),
    ),
} satisfies Partial<GroupHandlers<'Study'>>
