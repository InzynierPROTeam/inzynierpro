import {
  InvalidOralQuizSelection,
  OralQuizCheckAlreadyAnswered,
  OralQuizCheckNotFound,
  OralQuizCheckWithdrawn,
  OralQuizFormatUnsupported,
  OralQuizUnavailable,
} from '@inzpro/api-contracts/modules/oral-study/errors'
import { Effect, Option } from 'effect'
import * as SharedResponseMapper from '~backend/modules/gamification/http/SharedResponseMapper.js'
import type { GroupHandlers } from '~backend/runtime/http/GroupHandlers.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import {
  withContentAssetAddresses,
  withPageContentAssetAddresses,
} from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

import * as AnswerQuizCheckCommand from '../application/quiz/AnswerQuizCheckCommand.js'
import * as GetQuizChecksQuery from '../application/quiz/GetQuizChecksQuery.js'
import * as GetSessionQuizQuery from '../application/quiz/GetSessionQuizQuery.js'
import * as StartSessionQuizCommand from '../application/quiz/StartSessionQuizCommand.js'
import type { QuizCheck } from '../domain/quiz/SessionQuiz.js'
import * as OralStudyResponseMapper from './OralStudyResponseMapper.js'
import { pathAccessDenied, studySessionNotFound } from './StudyHandlerErrors.js'
import * as StudyRequestMapper from './StudyRequestMapper.js'

const signedQuizCheckResponse = withContentAssetAddresses(
  (check: QuizCheck) => OralStudyResponseMapper.revealedQuizCheckContents([check]),
  OralStudyResponseMapper.toQuizCheckResponse,
)

export const handlers = {
  GetOralSessionQuiz: ({ params }) =>
    StudyRequestMapper.sessionKey(params).pipe(
      Effect.flatMap(GetSessionQuizQuery.execute),
      Effect.map(
        Option.match({
          onNone: () => null,
          onSome: ({ quiz, availableFormats }) => ({
            quiz: Option.match(quiz, {
              onNone: () => null,
              onSome: OralStudyResponseMapper.toSessionQuizResponse,
            }),
            availableFormats,
          }),
        }),
      ),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
  GetOralQuizChecks: ({ params, query }) =>
    StudyRequestMapper.sessionKey(params).pipe(
      Effect.flatMap(key => GetQuizChecksQuery.execute({ ...key, page: query })),
      Effect.flatMap(
        withPageContentAssetAddresses(
          check => OralStudyResponseMapper.revealedQuizCheckContents([check]),
          OralStudyResponseMapper.toQuizCheckResponse,
        ),
      ),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        InvalidCursor: () => invalidCursor,
      }),
    ),
  StartOralSessionQuiz: ({ params, payload }) =>
    StudyRequestMapper.sessionKey(params).pipe(
      Effect.flatMap(key => StartSessionQuizCommand.execute({ ...key, formats: payload.formats })),
      Effect.map(OralStudyResponseMapper.toSessionQuizResponse),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        StudySessionNotFound: () => studySessionNotFound,
        QuizNotOffered: () => Effect.fail(new OralQuizUnavailable()),
        QuizFormatNotSupported: () => Effect.fail(new OralQuizFormatUnsupported()),
      }),
    ),
  AnswerOralQuizCheck: ({ params, payload }) =>
    StudyRequestMapper.sessionKey(params).pipe(
      Effect.flatMap(key =>
        AnswerQuizCheckCommand.execute({
          ...key,
          position: params.position,
          optionIds: payload.optionIds,
        }),
      ),
      Effect.flatMap(({ awardedXp, rewards, check, quiz }) =>
        signedQuizCheckResponse(check).pipe(
          Effect.map(signed => ({
            awardedXp,
            rewards: SharedResponseMapper.toResponse(rewards),
            check: signed,
            quiz: OralStudyResponseMapper.toSessionQuizResponse(quiz),
          })),
        ),
      ),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        QuizCheckNotFound: () => Effect.fail(new OralQuizCheckNotFound()),
        QuizCheckAlreadyAnswered: () => Effect.fail(new OralQuizCheckAlreadyAnswered()),
        QuizCheckWithdrawn: () => Effect.fail(new OralQuizCheckWithdrawn()),
        QuizSelectionNotAllowed: () => Effect.fail(new InvalidOralQuizSelection()),
      }),
    ),
} satisfies Partial<GroupHandlers<'OralStudy'>>
