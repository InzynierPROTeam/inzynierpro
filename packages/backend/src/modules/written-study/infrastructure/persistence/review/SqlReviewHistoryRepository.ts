import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ReviewHistoryRepository } from '../../../application/ports/ReviewHistoryRepository.js'
import { EvidenceSource } from '../../../domain/AnswerEvidence.js'
import { makeReviewReadStatements } from '../ReviewReadStatements.js'
import { makeReviewWriteStatements } from './ReviewWriteStatements.js'

const sourceColumns = EvidenceSource.$match({
  StudySessionAnswer: ({ sessionId, position }) => ({
    studySessionId: Option.some(sessionId),
    position: Option.some(position),
    mockExamAttemptId: Option.none(),
    attemptPosition: Option.none(),
  }),
  MockExamAnswer: ({ attemptId, position }) => ({
    studySessionId: Option.none(),
    position: Option.none(),
    mockExamAttemptId: Option.some(attemptId),
    attemptPosition: Option.some(position),
  }),
})

export const layer = Layer.effect(
  ReviewHistoryRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const reads = makeReviewReadStatements(sql)
    const writes = makeReviewWriteStatements(sql)

    return ReviewHistoryRepository.of({
      contents: Effect.fn('WrittenStudy.SqlReviewHistoryRepository.contents')(
        questionRevisionIds => reads.findRevisionContents(questionRevisionIds),
        InfrastructureError.wrap('ReviewHistoryRepository'),
      ),
      events: Effect.fn('WrittenStudy.SqlReviewHistoryRepository.events')(
        (userId, pathId, questionIds) => reads.findEvents({ userId, pathId, questionIds }),
        InfrastructureError.wrap('ReviewHistoryRepository'),
      ),
      addEvents: Effect.fn('WrittenStudy.SqlReviewHistoryRepository.addEvents')(function* (
        learner,
        evidence,
        rulesVersion,
      ) {
        const events = yield* writes.addLearningEvent(
          Arr.map(evidence, answer => ({
            userId: learner.userId,
            qualificationPathId: learner.qualificationPathId,
            userExamGoalVersion: learner.goalVersion,
            questionId: answer.questionId,
            questionRevisionId: answer.questionRevisionId,
            mode: answer.mode,
            isCorrect: answer.isCorrect,
            assistance: answer.assistance,
            answeredAt: answer.answeredAt,
            rulesVersion,
            ...sourceColumns(answer.source),
          })),
        )

        return new Map(events.map(event => [event.questionId, event.id]))
      }, InfrastructureError.wrap('ReviewHistoryRepository')),
      cards: Effect.fn('WrittenStudy.SqlReviewHistoryRepository.cards')(function* (
        userId,
        pathId,
        questionIds,
      ) {
        const rows = yield* reads.findCards({ userId, pathId, questionIds })

        return new Map(rows.map(({ questionId, ...card }) => [questionId, card]))
      }, InfrastructureError.wrap('ReviewHistoryRepository')),
      storeStates: Effect.fn('WrittenStudy.SqlReviewHistoryRepository.storeStates')(function* (
        states,
      ) {
        yield* writes.storeStates(Arr.map(states, ({ card, ...state }) => ({ ...card, ...state })))
      }, InfrastructureError.wrap('ReviewHistoryRepository')),
      deletePath: Effect.fn('WrittenStudy.SqlReviewHistoryRepository.deletePath')(function* (
        userId,
        pathId,
      ) {
        yield* writes.deletePathStates({ userId, pathId })
        yield* writes.deletePathLearningEvents({ userId, pathId })
      }, InfrastructureError.wrap('ReviewHistoryRepository')),
    })
  }),
)
