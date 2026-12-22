import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'
import type { OralStudyReader } from '~backend/modules/oral-study/application/OralStudyReader.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { makeReviewStatements } from './ReviewStatements.js'
import { makeSessionStatements } from './SessionStatements.js'

type ReviewReader = Pick<
  OralStudyReader['Service'],
  | 'reviewQueue'
  | 'reviewCandidates'
  | 'unfinishedReviewSession'
  | 'reviewState'
  | 'carriesCurrentContent'
  | 'answeredContentOnStudyDay'
>

export const oralReviewReader = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  const statements = makeReviewStatements(sql)
  const sessions = makeSessionStatements(sql)

  return {
    reviewQueue: Effect.fn('OralStudyReader.reviewQueue')(
      (userId, pathId, categoryId, moment, reportedIn) =>
        statements.findQueue({
          userId,
          pathId,
          categoryId,
          reportedIn,
          today: moment.today,
          at: moment.at,
        }),
      InfrastructureError.wrap('OralStudyReader'),
    ),
    reviewCandidates: Effect.fn('OralStudyReader.reviewCandidates')(
      (userId, pathId, categoryId, moment, limit, reportedIn) =>
        statements.findCandidates({
          userId,
          pathId,
          categoryId,
          reportedIn,
          today: moment.today,
          at: moment.at,
          limit,
        }),
      InfrastructureError.wrap('OralStudyReader'),
    ),
    unfinishedReviewSession: Effect.fn('OralStudyReader.unfinishedReviewSession')(
      (userId, pathId, categoryId) => sessions.findUnfinishedReview({ userId, pathId, categoryId }),
      InfrastructureError.wrap('OralStudyReader'),
    ),
    reviewState: Effect.fn('OralStudyReader.reviewState')(
      (userId, pathId, questionId) => statements.findCard({ userId, pathId, questionId }),
      InfrastructureError.wrap('OralStudyReader'),
    ),
    carriesCurrentContent: Effect.fn('OralStudyReader.carriesCurrentContent')(function* (
      oralRevisionId,
    ) {
      const { isCurrent } = yield* statements.findCurrentContent(oralRevisionId)

      return isCurrent
    }, InfrastructureError.wrap('OralStudyReader')),
    answeredContentOnStudyDay: Effect.fn('OralStudyReader.answeredContentOnStudyDay')(function* (
      userId,
      pathId,
      oralRevisionId,
      day,
    ) {
      const { answered } = yield* statements.findAnsweredContent({
        userId,
        pathId,
        oralRevisionId,
        day,
      })

      return answered
    }, InfrastructureError.wrap('OralStudyReader')),
  } satisfies ReviewReader
})
