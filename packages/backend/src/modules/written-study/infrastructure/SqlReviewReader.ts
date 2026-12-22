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
  | 'reviewStates'
  | 'revisionContents'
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
    reviewStates: Effect.fn('StudyReader.reviewStates')(function* (userId, pathId, questionIds) {
      const cards = yield* statements.findCards({ userId, pathId, questionIds })

      return new Map(cards.map(({ questionId, ...card }) => [questionId, card]))
    }, InfrastructureError.wrap('StudyReader')),
    revisionContents: Effect.fn('StudyReader.revisionContents')(function* (questionRevisionIds) {
      const contents = yield* statements.findRevisionContents(questionRevisionIds)

      return new Map(
        contents.map(({ questionRevisionId, ...content }) => [questionRevisionId, content]),
      )
    }, InfrastructureError.wrap('StudyReader')),
    answeredContentOnStudyDay: Effect.fn('StudyReader.answeredContentOnStudyDay')(function* (
      userId,
      pathId,
      questionRevisionIds,
      day,
    ) {
      const answered = yield* statements.findAnsweredContent({
        userId,
        pathId,
        questionRevisionIds,
        day,
      })

      return answered.map(({ questionRevisionId }) => questionRevisionId)
    }, InfrastructureError.wrap('StudyReader')),
  } satisfies ReviewReader
})
