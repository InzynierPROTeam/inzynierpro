import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { StudyProgressRepository } from '../../../application/ports/StudyProgressRepository.js'
import { makeProgressWriteStatements } from './ProgressWriteStatements.js'

export const layer = Layer.effect(
  StudyProgressRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeProgressWriteStatements(sql)

    return StudyProgressRepository.of({
      cover: Effect.fn('WrittenStudy.SqlStudyProgressRepository.cover')(
        (userId, pathId, questionId, questionRevisionId, roundNumber) =>
          statements.storeCoverage({
            userId,
            qualificationPathId: pathId,
            questionId,
            questionRevisionId,
            roundNumber,
          }),
        InfrastructureError.wrap('StudyProgressRepository'),
      ),
      storeRound: Effect.fn('WrittenStudy.SqlStudyProgressRepository.storeRound')(
        (userId, pathId, roundNumber) =>
          statements.storeLearningRound({ userId, qualificationPathId: pathId, roundNumber }),
        InfrastructureError.wrap('StudyProgressRepository'),
      ),
      deletePath: Effect.fn('WrittenStudy.SqlStudyProgressRepository.deletePath')(function* (
        userId,
        pathId,
      ) {
        yield* statements.deletePathCoverage({ userId, pathId })
        yield* statements.deletePathLearningRounds({ userId, pathId })
      }, InfrastructureError.wrap('StudyProgressRepository')),
    })
  }),
)
