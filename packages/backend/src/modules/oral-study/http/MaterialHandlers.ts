import {
  DailyPlanSettingsConflict,
  InvalidDailyPlanSettings,
} from '@inzpro/api-contracts/modules/daily-plan/errors'
import { utcIsoDateTimeToDateTimeUtc } from '@inzpro/domain/common/date-time'
import { targetDatePlanPreference } from '@inzpro/domain/modules/daily-plan/daily-plan'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import {
  questionReferenceContents,
  type WithQuestionReferences,
  withOralQuestionReferences,
} from '~backend/modules/learning-content/public.js'
import * as SharedDailyPlanResponseMapper from '~backend/modules/learning/http/SharedDailyPlanResponseMapper.js'
import type { GroupHandlers } from '~backend/runtime/http/GroupHandlers.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import {
  withContentAssetAddresses,
  withPageContentAssetAddresses,
} from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

import * as ChangeDailyPlanSettingsCommand from '../application/material/ChangeDailyPlanSettingsCommand.js'
import * as GetCategoriesQuery from '../application/material/GetCategoriesQuery.js'
import * as GetCategoryQuery from '../application/material/GetCategoryQuery.js'
import * as GetCategoryQuestionsQuery from '../application/material/GetCategoryQuestionsQuery.js'
import * as GetQuestionDetailsQuery from '../application/material/GetQuestionDetailsQuery.js'
import * as OpenDailyPlanCommand from '../application/material/OpenDailyPlanCommand.js'
import type { QuestionDetails } from '../domain/QuestionDetails.js'
import * as OralStudyResponseMapper from './OralStudyResponseMapper.js'
import { pathAccessDenied, categoryNotFound, questionNotFound } from './StudyHandlerErrors.js'
import * as StudyRequestMapper from './StudyRequestMapper.js'

const signedQuestionDetailsResponse = withContentAssetAddresses(
  ({ question, references }: WithQuestionReferences<QuestionDetails>) => [
    question.body,
    question.answer,
    ...Option.toArray(question.expansion),
    ...questionReferenceContents(references),
  ],
  OralStudyResponseMapper.toQuestionDetailsResponse,
)

const questionDetailsResponse = (pathId: QualificationPathId) => (details: QuestionDetails) =>
  withOralQuestionReferences(pathId)(details).pipe(Effect.flatMap(signedQuestionDetailsResponse))

export const handlers = {
  GetOralMaterials: ({ params, query }) =>
    StudyRequestMapper.pathKey(params).pipe(
      Effect.flatMap(key => GetCategoriesQuery.execute({ ...key, page: query })),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        InvalidCursor: () => invalidCursor,
      }),
    ),
  GetOralCategory: ({ params }) =>
    StudyRequestMapper.pathKey(params).pipe(
      Effect.flatMap(key => GetCategoryQuery.execute({ ...key, categoryId: params.categoryId })),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        StudyCategoryNotFound: () => categoryNotFound,
      }),
    ),
  GetOralCategoryQuestions: ({ params, query }) =>
    StudyRequestMapper.pathKey(params).pipe(
      Effect.flatMap(key =>
        GetCategoryQuestionsQuery.execute({
          ...key,
          categoryId: params.categoryId,
          page: query,
        }),
      ),
      Effect.flatMap(
        withPageContentAssetAddresses(
          question => [question.body],
          OralStudyResponseMapper.toCategoryQuestionResponse,
        ),
      ),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        InvalidCursor: () => invalidCursor,
      }),
    ),
  GetOralDailyPlan: ({ params }) =>
    StudyRequestMapper.pathKey(params).pipe(
      Effect.flatMap(OpenDailyPlanCommand.execute),
      Effect.map(SharedDailyPlanResponseMapper.toResponse),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
  ChangeOralDailyPlanSettings: ({ params, payload }) =>
    StudyRequestMapper.pathKey(params).pipe(
      Effect.flatMap(key =>
        ChangeDailyPlanSettingsCommand.execute({
          ...key,
          change: {
            preference:
              payload.preference.mode === targetDatePlanPreference
                ? {
                    mode: payload.preference.mode,
                    targetDate: utcIsoDateTimeToDateTimeUtc(payload.preference.targetDate),
                  }
                : payload.preference,
            expectedVersion: payload.expectedVersion,
          },
        }),
      ),
      Effect.map(SharedDailyPlanResponseMapper.toResponse),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        StaleDailyPlanSettings: () => Effect.fail(new DailyPlanSettingsConflict()),
        InvalidPlanPreference: () => Effect.fail(new InvalidDailyPlanSettings()),
      }),
    ),
  GetOralQuestionDetails: ({ params }) =>
    StudyRequestMapper.pathKey(params).pipe(
      Effect.flatMap(key =>
        GetQuestionDetailsQuery.execute({ ...key, questionId: params.questionId }),
      ),
      Effect.flatMap(questionDetailsResponse(params.qualificationPathId)),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        QuestionNotOnPath: () => questionNotFound,
      }),
    ),
} satisfies Partial<GroupHandlers<'OralStudy'>>
