import type { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'
import { studyDayOf } from '~api/modules/learning/domain/study-day.rules.js'
import { toStudyReadError } from '~api/modules/written-study/application/errors.js'
import type { StudyReader } from '~api/modules/written-study/application/study.reader.js'
import { type SessionCandidate } from '~api/modules/written-study/domain/study-session.model.js'

import { type CandidateRow } from './material.statements.postgres.js'
import { makeReviewStatements } from './review.statements.postgres.js'

type ReviewReader = Pick<
  StudyReader['Service'],
  | 'reviewQueue'
  | 'reviewCandidates'
  | 'reviewState'
  | 'carriesCurrentContent'
  | 'answeredContentOnStudyDay'
>

const toCandidates = (
  rows: ReadonlyArray<typeof CandidateRow.Type>,
): ReadonlyArray<SessionCandidate> => {
  const candidates = new Map<string, SessionCandidate & { answerIds: Array<QuestionAnswerId> }>()

  for (const row of rows) {
    const candidate = candidates.get(row.questionRevisionId) ?? {
      questionId: row.questionId,
      questionRevisionId: row.questionRevisionId,
      answerIds: [],
    }

    candidate.answerIds.push(row.answerId)
    candidates.set(row.questionRevisionId, candidate)
  }

  return [...candidates.values()]
}

export const writtenReviewReader = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  const statements = makeReviewStatements(sql)

  return {
    reviewQueue: Effect.fn('StudyReader.reviewQueue')(
      (userId, pathId, documentId, now) =>
        statements.findQueue({ userId, pathId, documentId, today: studyDayOf(now), at: now }),
      toStudyReadError,
    ),
    reviewCandidates: Effect.fn('StudyReader.reviewCandidates')(function* (
      userId,
      pathId,
      documentId,
      now,
      limit,
    ) {
      return toCandidates(
        yield* statements.findCandidates({
          userId,
          pathId,
          documentId,
          today: studyDayOf(now),
          at: now,
          limit,
        }),
      )
    }, toStudyReadError),
    reviewState: Effect.fn('StudyReader.reviewState')(
      (userId, pathId, questionId) => statements.findCard({ userId, pathId, questionId }),
      toStudyReadError,
    ),
    carriesCurrentContent: Effect.fn('StudyReader.carriesCurrentContent')(function* (
      questionRevisionId,
    ) {
      const { isCurrent } = yield* statements.findCurrentContent(questionRevisionId)

      return isCurrent
    }, toStudyReadError),
    answeredContentOnStudyDay: Effect.fn('StudyReader.answeredContentOnStudyDay')(function* (
      userId,
      pathId,
      questionRevisionId,
      day,
    ) {
      const { answered } = yield* statements.findAnsweredContent({
        userId,
        pathId,
        questionRevisionId,
        day,
      })

      return answered
    }, toStudyReadError),
  } satisfies ReviewReader
})
