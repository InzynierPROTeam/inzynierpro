import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'
import { studyDayOf } from '~api/modules/learning/domain/study-day.rules.js'
import { toStudyReadError } from '~api/modules/oral-study/application/errors.js'
import type { OralStudyReader } from '~api/modules/oral-study/application/oral-study.reader.js'

import { makeReviewStatements } from './review.statements.postgres.js'
import { makeSessionStatements } from './session.statements.postgres.js'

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
      (userId, pathId, categoryId, now, reportedIn) =>
        statements.findQueue({
          userId,
          pathId,
          categoryId,
          reportedIn,
          today: studyDayOf(now),
          at: now,
        }),
      toStudyReadError,
    ),
    reviewCandidates: Effect.fn('OralStudyReader.reviewCandidates')(
      (userId, pathId, categoryId, now, limit, reportedIn) =>
        statements.findCandidates({
          userId,
          pathId,
          categoryId,
          reportedIn,
          today: studyDayOf(now),
          at: now,
          limit,
        }),
      toStudyReadError,
    ),
    unfinishedReviewSession: Effect.fn('OralStudyReader.unfinishedReviewSession')(
      (userId, pathId, categoryId) => sessions.findUnfinishedReview({ userId, pathId, categoryId }),
      toStudyReadError,
    ),
    reviewState: Effect.fn('OralStudyReader.reviewState')(
      (userId, pathId, questionId) => statements.findCard({ userId, pathId, questionId }),
      toStudyReadError,
    ),
    carriesCurrentContent: Effect.fn('OralStudyReader.carriesCurrentContent')(function* (
      oralRevisionId,
    ) {
      const { isCurrent } = yield* statements.findCurrentContent(oralRevisionId)

      return isCurrent
    }, toStudyReadError),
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
    }, toStudyReadError),
  } satisfies ReviewReader
})
