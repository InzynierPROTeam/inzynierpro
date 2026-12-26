import { UserId } from '@inzpro/domain/modules/identity/user'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  writtenLearningRounds,
  writtenQuestionCoverage,
} from '~backend/database/tables/written-study.js'
import * as Table from '~backend/runtime/database/Table.js'

const PathLearner = Schema.Struct({ userId: UserId, pathId: QualificationPathId })

export const makeProgressWriteStatements = (sql: SqlClient.SqlClient) => ({
  storeCoverage: SqlSchema.void({
    Request: writtenQuestionCoverage.insertSchema(
      'userId',
      'qualificationPathId',
      'questionId',
      'questionRevisionId',
      'roundNumber',
    ),
    execute: values => sql`
        INSERT INTO ${writtenQuestionCoverage} ${sql.insert(values)}
        ON CONFLICT (${Table.names(
          writtenQuestionCoverage.userId,
          writtenQuestionCoverage.qualificationPathId,
          writtenQuestionCoverage.questionId,
        )}) DO UPDATE
        SET ${Table.assignExcluded(
          writtenQuestionCoverage.questionRevisionId,
          writtenQuestionCoverage.roundNumber,
        )},
          ${Table.names(writtenQuestionCoverage.coveredAt)} = clock_timestamp()
      `,
  }),
  storeLearningRound: SqlSchema.void({
    Request: writtenLearningRounds.insertSchema('userId', 'qualificationPathId', 'roundNumber'),
    execute: values => sql`
        INSERT INTO ${writtenLearningRounds} ${sql.insert(values)}
        ON CONFLICT (${Table.names(
          writtenLearningRounds.userId,
          writtenLearningRounds.qualificationPathId,
        )}) DO UPDATE
        SET ${Table.assignExcluded(writtenLearningRounds.roundNumber)}
      `,
  }),
  deletePathCoverage: SqlSchema.void({
    Request: PathLearner,
    execute: ({ userId, pathId }) => sql`
        DELETE FROM ${writtenQuestionCoverage}
        WHERE ${writtenQuestionCoverage.userId} = ${userId}
          AND ${writtenQuestionCoverage.qualificationPathId} = ${pathId}
      `,
  }),
  deletePathLearningRounds: SqlSchema.void({
    Request: PathLearner,
    execute: ({ userId, pathId }) => sql`
        DELETE FROM ${writtenLearningRounds}
        WHERE ${writtenLearningRounds.userId} = ${userId}
          AND ${writtenLearningRounds.qualificationPathId} = ${pathId}
      `,
  }),
})
