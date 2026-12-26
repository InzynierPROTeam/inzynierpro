import { pathOralQuestionScope } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { Effect, Option } from 'effect'
import type { GroupHandlers } from '~backend/runtime/http/GroupHandlers.js'

import * as GetReviewPreviewQuery from '../application/GetReviewPreviewQuery.js'
import * as StartReviewSessionCommand from '../application/StartReviewSessionCommand.js'
import * as OralStudyResponseMapper from './OralStudyResponseMapper.js'
import {
  pathAccessDenied,
  categoryNotFound,
  districtChamberNotChosen,
  staleSessionPreview,
  studySessionAlreadyStarted,
} from './StudyHandlerErrors.js'
import * as StudyRequestMapper from './StudyRequestMapper.js'

export const handlers = {
  GetOralReviewPreview: ({ params, query }) =>
    StudyRequestMapper.pathKey(params).pipe(
      Effect.flatMap(key =>
        GetReviewPreviewQuery.execute({
          ...key,
          categoryId: Option.fromNullishOr(query.categoryId),
          questionScope: query.questionScope ?? pathOralQuestionScope,
        }),
      ),
      Effect.map(Option.map(OralStudyResponseMapper.toReviewPreviewResponse)),
      Effect.map(Option.getOrNull),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        DistrictChamberNotChosen: () => districtChamberNotChosen,
      }),
    ),
  StartOralReviewSession: ({ params, payload }) =>
    StudyRequestMapper.pathKey(params).pipe(
      Effect.flatMap(key =>
        StartReviewSessionCommand.execute({
          ...key,
          categoryId: Option.fromNullishOr(payload.categoryId),
          questionCount: payload.questionCount,
          questionScope: payload.questionScope ?? pathOralQuestionScope,
        }),
      ),
      Effect.map(OralStudyResponseMapper.toSessionResponse),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        DistrictChamberNotChosen: () => districtChamberNotChosen,
        StudyCategoryNotFound: () => categoryNotFound,
        StaleSessionScope: () => staleSessionPreview,
        UnfinishedSessionExists: studySessionAlreadyStarted,
      }),
    ),
} satisfies Partial<GroupHandlers<'OralStudy'>>
