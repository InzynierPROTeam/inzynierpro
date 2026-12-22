import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import {
  AttemptQuestionConflict,
  AttemptQuestionNotFound,
  AttemptQuestionWithdrawn,
  InvalidAttemptAnswer,
  MockExamAttemptNotFound,
  MockExamAttemptNotInProgress,
  MockExamAttemptPaused,
  MockExamRetryUnavailable,
  MockExamUnavailable,
} from '@inzpro/api-contracts/modules/mock-exams/errors'
import { PathAccessDenied } from '@inzpro/api-contracts/modules/preparation/errors'
import type { MockExamAttemptId } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import { questionReferenceContents } from '~backend/modules/learning-content/public.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'
import { withPageContentAssetAddresses } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

import * as AbandonAttemptCommand from '../application/AbandonAttemptCommand.js'
import * as AttemptView from '../application/AttemptView.js'
import * as FinishAttemptCommand from '../application/FinishAttemptCommand.js'
import * as FinishExpiredAttemptCommand from '../application/FinishExpiredAttemptCommand.js'
import * as FlagAttemptQuestionCommand from '../application/FlagAttemptQuestionCommand.js'
import * as GetAttemptQuestionQuery from '../application/GetAttemptQuestionQuery.js'
import * as GetAttemptReviewQuery from '../application/GetAttemptReviewQuery.js'
import * as GetLatestMockExamAttemptQuery from '../application/GetLatestMockExamAttemptQuery.js'
import * as GetMockExamAttemptQuery from '../application/GetMockExamAttemptQuery.js'
import * as GetMockExamHistoryQuery from '../application/GetMockExamHistoryQuery.js'
import * as GetMockExamPreviewQuery from '../application/GetMockExamPreviewQuery.js'
import * as PauseAttemptCommand from '../application/PauseAttemptCommand.js'
import * as ResumeAttemptCommand from '../application/ResumeAttemptCommand.js'
import * as SaveAttemptDraftCommand from '../application/SaveAttemptDraftCommand.js'
import * as StartAttemptCommand from '../application/StartAttemptCommand.js'
import * as StartRetryCommand from '../application/StartRetryCommand.js'
import * as MockExamResponseMapper from './MockExamResponseMapper.js'

type AttemptParams = {
  readonly qualificationPathId: QualificationPathId
  readonly attemptId: MockExamAttemptId
}

const attemptKey = ({ qualificationPathId, attemptId }: AttemptParams) =>
  Effect.map(CurrentUser, user => ({
    userId: user.id,
    pathId: qualificationPathId,
    attemptId,
  }))

const finishExpiredAttempt = (pathId: QualificationPathId) =>
  CurrentUser.pipe(Effect.tap(user => FinishExpiredAttemptCommand.execute(user.id, pathId)))

const writtenAttempt = (key: Parameters<typeof AttemptView.readStoredAttemptView>[0]) =>
  AttemptView.readStoredAttemptView(key).pipe(Effect.map(MockExamResponseMapper.toAttemptResponse))

const nullableAttempt = <E, R>(
  view: Effect.Effect<Effect.Success<ReturnType<typeof GetMockExamAttemptQuery.execute>>, E, R>,
) =>
  Effect.map(view, found =>
    Option.getOrNull(Option.map(found, MockExamResponseMapper.toAttemptResponse)),
  )

const pathAccessDenied = () => Effect.fail(new PathAccessDenied())
const attemptNotFound = () => Effect.fail(new MockExamAttemptNotFound())
const attemptNotInProgress = () => Effect.fail(new MockExamAttemptNotInProgress())
const attemptPaused = () => Effect.fail(new MockExamAttemptPaused())
const questionNotFound = () => Effect.fail(new AttemptQuestionNotFound())

const transitionErrors = {
  PathPermissionDenied: pathAccessDenied,
  MockExamAttemptNotFound: attemptNotFound,
  MockExamAttemptNotInProgress: attemptNotInProgress,
}

export const layer = HttpApiBuilder.group(ServerApi, 'MockExams', handlers =>
  handlers
    .handle('GetMockExamPreview', ({ params }) =>
      finishExpiredAttempt(params.qualificationPathId).pipe(
        Effect.flatMap(user =>
          GetMockExamPreviewQuery.execute(user.id, params.qualificationPathId),
        ),
        Effect.map(MockExamResponseMapper.toPreviewResponse),
        Effect.catchTags({ PathPermissionDenied: pathAccessDenied }),
      ),
    )
    .handle('StartMockExamAttempt', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          StartAttemptCommand.execute(user.id, params.qualificationPathId).pipe(
            Effect.flatMap(attemptId =>
              writtenAttempt({ userId: user.id, pathId: params.qualificationPathId, attemptId }),
            ),
          ),
        ),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          MockExamUnavailable: ({ reason }) => Effect.fail(new MockExamUnavailable({ reason })),
        }),
      ),
    )
    .handle('RetryMockExamAttempt', ({ params }) =>
      attemptKey(params).pipe(
        Effect.flatMap(source =>
          StartRetryCommand.execute(source).pipe(
            Effect.flatMap(attemptId => writtenAttempt({ ...source, attemptId })),
          ),
        ),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          MockExamRetryUnavailable: ({ reason }) =>
            Effect.fail(new MockExamRetryUnavailable({ reason })),
        }),
      ),
    )
    .handle('GetMockExamAttempt', ({ params }) =>
      finishExpiredAttempt(params.qualificationPathId).pipe(
        Effect.andThen(attemptKey(params)),
        Effect.flatMap(GetMockExamAttemptQuery.execute),
        nullableAttempt,
        Effect.catchTags({ PathPermissionDenied: pathAccessDenied }),
      ),
    )
    .handle('GetLatestMockExamAttempt', ({ params }) =>
      finishExpiredAttempt(params.qualificationPathId).pipe(
        Effect.flatMap(user =>
          GetLatestMockExamAttemptQuery.execute(user.id, params.qualificationPathId),
        ),
        nullableAttempt,
        Effect.catchTags({ PathPermissionDenied: pathAccessDenied }),
      ),
    )
    .handle('GetAttemptQuestion', ({ params }) =>
      finishExpiredAttempt(params.qualificationPathId).pipe(
        Effect.andThen(attemptKey(params)),
        Effect.flatMap(key => GetAttemptQuestionQuery.execute(key, params.position)),
        Effect.map(found =>
          Option.getOrNull(Option.map(found, MockExamResponseMapper.toQuestionResponse)),
        ),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          MockExamAttemptPaused: attemptPaused,
        }),
      ),
    )
    .handle('SaveAttemptAnswer', ({ params, payload }) =>
      attemptKey(params).pipe(
        Effect.flatMap(key => SaveAttemptDraftCommand.execute(key, params.position, payload)),
        Effect.map(MockExamResponseMapper.toQuestionResponse),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          AttemptQuestionNotFound: questionNotFound,
          MockExamAttemptNotInProgress: attemptNotInProgress,
          MockExamAttemptPaused: attemptPaused,
          AttemptQuestionWithdrawn: () => Effect.fail(new AttemptQuestionWithdrawn()),
          InvalidAttemptAnswer: () => Effect.fail(new InvalidAttemptAnswer()),
          AttemptQuestionConflict: ({ current }) =>
            Effect.fail(
              new AttemptQuestionConflict({
                question: MockExamResponseMapper.toQuestionResponse(current),
              }),
            ),
        }),
      ),
    )
    .handle('FlagAttemptQuestion', ({ params, payload }) =>
      attemptKey(params).pipe(
        Effect.flatMap(key =>
          FlagAttemptQuestionCommand.execute(key, params.position, payload.isFlagged),
        ),
        Effect.map(MockExamResponseMapper.toQuestionResponse),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          AttemptQuestionNotFound: questionNotFound,
          MockExamAttemptNotInProgress: attemptNotInProgress,
          MockExamAttemptPaused: attemptPaused,
        }),
      ),
    )
    .handle('PauseMockExamAttempt', ({ params }) =>
      attemptKey(params).pipe(
        Effect.tap(PauseAttemptCommand.execute),
        Effect.flatMap(writtenAttempt),
        Effect.catchTags(transitionErrors),
      ),
    )
    .handle('ResumeMockExamAttempt', ({ params }) =>
      attemptKey(params).pipe(
        Effect.tap(ResumeAttemptCommand.execute),
        Effect.flatMap(writtenAttempt),
        Effect.catchTags(transitionErrors),
      ),
    )
    .handle('FinishMockExamAttempt', ({ params }) =>
      attemptKey(params).pipe(
        Effect.flatMap(key =>
          Effect.all({
            rewards: FinishAttemptCommand.execute(key).pipe(
              Effect.map(({ roundReward, badges }) => ({
                roundReward: Option.getOrNull(roundReward),
                badges,
              })),
            ),
            attempt: writtenAttempt(key),
          }),
        ),
        Effect.catchTags(transitionErrors),
      ),
    )
    .handle('AbandonMockExamAttempt', ({ params }) =>
      attemptKey(params).pipe(
        Effect.tap(AbandonAttemptCommand.execute),
        Effect.flatMap(writtenAttempt),
        Effect.catchTags(transitionErrors),
      ),
    )
    .handle('GetMockExamHistory', ({ params, query }) =>
      finishExpiredAttempt(params.qualificationPathId).pipe(
        Effect.flatMap(user =>
          GetMockExamHistoryQuery.execute(user.id, params.qualificationPathId, query),
        ),
        Effect.map(page =>
          MockExamResponseMapper.toPageResponse(
            mapCursorPage(page, MockExamResponseMapper.toSummaryResponse),
          ),
        ),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          InvalidCursor: () => invalidCursor,
        }),
      ),
    )
    .handle('GetAttemptReview', ({ params, query }) =>
      finishExpiredAttempt(params.qualificationPathId).pipe(
        Effect.andThen(attemptKey(params)),
        Effect.flatMap(key => GetAttemptReviewQuery.execute(key, query)),
        Effect.flatMap(
          withPageContentAssetAddresses(
            (question: MockExamResponseMapper.ReviewItem) => [
              question.explanation,
              ...questionReferenceContents(question.references),
            ],
            MockExamResponseMapper.toReviewQuestionResponse,
          ),
        ),
        Effect.map(MockExamResponseMapper.toPageResponse),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          InvalidCursor: () => invalidCursor,
        }),
      ),
    ),
)
