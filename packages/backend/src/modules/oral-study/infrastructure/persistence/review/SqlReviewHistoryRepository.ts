import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ReviewHistoryRepository } from '../../../application/ports/ReviewHistoryRepository.js'
import { makeReviewReadStatements, type ReviewEventRow } from '../ReviewReadStatements.js'
import { makeReviewWriteStatements } from './ReviewWriteStatements.js'

const toStoredEvent = ({ selfAssessment, isCorrect, ...event }: ReviewEventRow) => ({
  ...event,
  selfAssessment: Option.fromNullOr(selfAssessment),
  isCorrect: Option.fromNullOr(isCorrect),
})

export const layer = Layer.effect(
  ReviewHistoryRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const reads = makeReviewReadStatements(sql)
    const writes = makeReviewWriteStatements(sql)

    return ReviewHistoryRepository.of({
      contents: Effect.fn('OralStudy.SqlReviewHistoryRepository.contents')(
        oralRevisionIds => reads.findRevisionContents(oralRevisionIds),
        InfrastructureError.wrap('ReviewHistoryRepository'),
      ),
      events: Effect.fn('OralStudy.SqlReviewHistoryRepository.events')(function* (
        userId,
        pathId,
        questionIds,
      ) {
        const rows = yield* reads.findEvents({ userId, pathId, questionIds })

        return rows.map(toStoredEvent)
      }, InfrastructureError.wrap('ReviewHistoryRepository')),
      addEvent: Effect.fn('OralStudy.SqlReviewHistoryRepository.addEvent')(function* (
        learner,
        evidence,
        rulesVersion,
      ) {
        yield* writes.addLearningEvent({
          userId: learner.userId,
          qualificationPathId: learner.qualificationPathId,
          userExamGoalVersion: learner.goalVersion,
          questionId: evidence.questionId,
          oralRevisionId: evidence.oralRevisionId,
          mode: evidence.mode,
          selfAssessment: evidence.selfAssessment,
          answeredAt: evidence.answeredAt,
          rulesVersion,
          studySessionId: evidence.sessionId,
          position: evidence.position,
        })
      }, InfrastructureError.wrap('ReviewHistoryRepository')),
      storeStates: Effect.fn('OralStudy.SqlReviewHistoryRepository.storeStates')(function* (
        states,
      ) {
        yield* writes.storeStates(Arr.map(states, ({ card, ...state }) => ({ ...card, ...state })))
      }, InfrastructureError.wrap('ReviewHistoryRepository')),
      deletePath: Effect.fn('OralStudy.SqlReviewHistoryRepository.deletePath')(function* (
        userId,
        pathId,
      ) {
        yield* writes.deletePathStates({ userId, pathId })
        yield* writes.deletePathLearningEvents({ userId, pathId })
      }, InfrastructureError.wrap('ReviewHistoryRepository')),
    })
  }),
)
