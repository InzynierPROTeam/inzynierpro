import type { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'
import type { StudyReader } from '~backend/modules/written-study/application/StudyReader.js'
import { type SessionCandidate } from '~backend/modules/written-study/domain/StudySessionModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { type CandidateRow } from './MaterialStatements.js'
import { makeReviewStatements } from './ReviewStatements.js'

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
      (userId, pathId, documentId, moment) =>
        statements.findQueue({ userId, pathId, documentId, today: moment.today, at: moment.at }),
      InfrastructureError.wrap('StudyReader'),
    ),
    reviewCandidates: Effect.fn('StudyReader.reviewCandidates')(function* (
      userId,
      pathId,
      documentId,
      moment,
      limit,
    ) {
      return toCandidates(
        yield* statements.findCandidates({
          userId,
          pathId,
          documentId,
          today: moment.today,
          at: moment.at,
          limit,
        }),
      )
    }, InfrastructureError.wrap('StudyReader')),
    reviewState: Effect.fn('StudyReader.reviewState')(
      (userId, pathId, questionId) => statements.findCard({ userId, pathId, questionId }),
      InfrastructureError.wrap('StudyReader'),
    ),
    carriesCurrentContent: Effect.fn('StudyReader.carriesCurrentContent')(function* (
      questionRevisionId,
    ) {
      const { isCurrent } = yield* statements.findCurrentContent(questionRevisionId)

      return isCurrent
    }, InfrastructureError.wrap('StudyReader')),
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
    }, InfrastructureError.wrap('StudyReader')),
  } satisfies ReviewReader
})
