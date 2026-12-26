import {
  DailyPlanSettingsConflict,
  InvalidDailyPlanSettings,
} from '@inzpro/api-contracts/modules/daily-plan/errors'
import { utcIsoDateTimeToDateTimeUtc } from '@inzpro/domain/common/date-time'
import { targetDatePlanPreference } from '@inzpro/domain/modules/daily-plan/daily-plan'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import {
  questionReferenceContents,
  type WithQuestionReferences,
  withWrittenQuestionReferences,
} from '~backend/modules/learning-content/public.js'
import * as SharedDailyPlanResponseMapper from '~backend/modules/learning/http/SharedDailyPlanResponseMapper.js'
import type { GroupHandlers } from '~backend/runtime/http/GroupHandlers.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import { withContentAssetAddresses } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

import * as ChangeDailyPlanSettingsCommand from '../application/material/ChangeDailyPlanSettingsCommand.js'
import * as GetDocumentQuery from '../application/material/GetDocumentQuery.js'
import * as GetDocumentQuestionsQuery from '../application/material/GetDocumentQuestionsQuery.js'
import * as GetDocumentsQuery from '../application/material/GetDocumentsQuery.js'
import * as GetQuestionDetailsQuery from '../application/material/GetQuestionDetailsQuery.js'
import * as OpenDailyPlanCommand from '../application/material/OpenDailyPlanCommand.js'
import type { QuestionDetails } from '../domain/QuestionDetails.js'
import { pathAccessDenied, documentNotFound, questionNotFound } from './StudyHandlerErrors.js'
import * as StudyRequestMapper from './StudyRequestMapper.js'
import * as WrittenStudyResponseMapper from './WrittenStudyResponseMapper.js'

const signedQuestionDetailsResponse = withContentAssetAddresses(
  ({ question, references }: WithQuestionReferences<QuestionDetails>) => [
    question.explanation,
    ...questionReferenceContents(references),
  ],
  WrittenStudyResponseMapper.toQuestionDetailsResponse,
)

const questionDetailsResponse = (pathId: QualificationPathId) => (details: QuestionDetails) =>
  withWrittenQuestionReferences(pathId)(details).pipe(Effect.flatMap(signedQuestionDetailsResponse))

export const handlers = {
  GetDocuments: ({ params, query }) =>
    StudyRequestMapper.pathKey(params).pipe(
      Effect.flatMap(key => GetDocumentsQuery.execute({ ...key, page: query })),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        InvalidCursor: () => invalidCursor,
      }),
    ),
  GetDocument: ({ params }) =>
    StudyRequestMapper.pathKey(params).pipe(
      Effect.flatMap(key => GetDocumentQuery.execute({ ...key, documentId: params.documentId })),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        StudyDocumentNotFound: () => documentNotFound,
      }),
    ),
  GetDocumentQuestions: ({ params, query }) =>
    StudyRequestMapper.pathKey(params).pipe(
      Effect.flatMap(key =>
        GetDocumentQuestionsQuery.execute({
          ...key,
          documentId: params.documentId,
          page: query,
        }),
      ),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        InvalidCursor: () => invalidCursor,
      }),
    ),
  GetDailyPlan: ({ params }) =>
    StudyRequestMapper.pathKey(params).pipe(
      Effect.flatMap(OpenDailyPlanCommand.execute),
      Effect.map(SharedDailyPlanResponseMapper.toResponse),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
  ChangeDailyPlanSettings: ({ params, payload }) =>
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
  GetQuestionDetails: ({ params }) =>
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
} satisfies Partial<GroupHandlers<'Study'>>
