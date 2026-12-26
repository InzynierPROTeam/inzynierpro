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
      cover: Effect.fn('OralStudy.SqlStudyProgressRepository.cover')(
        (userId, pathId, questionId, oralRevisionId, roundNumber) =>
          statements.storeCoverage({
            userId,
            qualificationPathId: pathId,
            questionId,
            oralRevisionId,
            roundNumber,
          }),
        InfrastructureError.wrap('StudyProgressRepository'),
      ),
      storeRound: Effect.fn('OralStudy.SqlStudyProgressRepository.storeRound')(
        (userId, pathId, roundNumber) =>
          statements.storeLearningRound({ userId, qualificationPathId: pathId, roundNumber }),
        InfrastructureError.wrap('StudyProgressRepository'),
      ),
      deletePath: Effect.fn('OralStudy.SqlStudyProgressRepository.deletePath')(function* (
        userId,
        pathId,
      ) {
        yield* statements.deletePathCoverage({ userId, pathId })
        yield* statements.deletePathLearningRounds({ userId, pathId })
      }, InfrastructureError.wrap('StudyProgressRepository')),
    })
  }),
)
