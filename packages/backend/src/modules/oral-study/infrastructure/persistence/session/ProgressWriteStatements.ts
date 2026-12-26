import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { oralLearningRounds, oralQuestionCoverage } from '~backend/database/tables/oral-study.js'
import { LearningRoundNumber } from '~backend/modules/learning/public.js'
import * as Table from '~backend/runtime/database/Table.js'

const PathLearner = Schema.Struct({ userId: UserId, pathId: QualificationPathId })

export const makeProgressWriteStatements = (sql: SqlClient.SqlClient) => ({
  storeCoverage: SqlSchema.void({
    Request: Schema.Struct({
      userId: UserId,
      qualificationPathId: QualificationPathId,
      questionId: OralQuestionId,
      oralRevisionId: OralRevisionId,
      roundNumber: LearningRoundNumber,
    }),
    execute: values => sql`
      INSERT INTO ${oralQuestionCoverage} ${sql.insert(values)}
      ON CONFLICT (${Table.names(
        oralQuestionCoverage.userId,
        oralQuestionCoverage.qualificationPathId,
        oralQuestionCoverage.questionId,
      )}) DO UPDATE
      SET ${Table.assignExcluded(
        oralQuestionCoverage.oralRevisionId,
        oralQuestionCoverage.roundNumber,
      )},
        ${Table.names(oralQuestionCoverage.coveredAt)} = clock_timestamp()
    `,
  }),
  storeLearningRound: SqlSchema.void({
    Request: oralLearningRounds.insertSchema('userId', 'qualificationPathId', 'roundNumber'),
    execute: values => sql`
      INSERT INTO ${oralLearningRounds} ${sql.insert(values)}
      ON CONFLICT (${Table.names(
        oralLearningRounds.userId,
        oralLearningRounds.qualificationPathId,
      )}) DO UPDATE
      SET ${Table.assignExcluded(oralLearningRounds.roundNumber)}
    `,
  }),
  deletePathCoverage: SqlSchema.void({
    Request: PathLearner,
    execute: ({ userId, pathId }) => sql`
      DELETE FROM ${oralQuestionCoverage}
      WHERE ${oralQuestionCoverage.userId} = ${userId}
        AND ${oralQuestionCoverage.qualificationPathId} = ${pathId}
    `,
  }),
  deletePathLearningRounds: SqlSchema.void({
    Request: PathLearner,
    execute: ({ userId, pathId }) => sql`
      DELETE FROM ${oralLearningRounds}
      WHERE ${oralLearningRounds.userId} = ${userId}
        AND ${oralLearningRounds.qualificationPathId} = ${pathId}
    `,
  }),
})
