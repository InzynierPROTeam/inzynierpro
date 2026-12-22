import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { DailyPlanSettingsVersion } from '@inzpro/domain/modules/daily-plan/daily-plan'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import {
  writtenDailyPlans,
  writtenDailyPlanSettings,
} from '~backend/database/tables/written-study.js'
import { LearningRoundNumber } from '~backend/modules/learning/domain/LearningRoundModel.js'

const dailyPlan = Table.select({
  ...writtenDailyPlans.pick('studyDay'),
  round: writtenDailyPlans.roundNumber,
  ...writtenDailyPlans.pick(
    'targetDate',
    'remainingQuestionCount',
    'targetQuestionCount',
    'completedQuestionCount',
  ),
  settingsVersion: writtenDailyPlans.planSettingsVersion,
  ...writtenDailyPlans.pick('roundCompletedAt'),
})

export const dailyPlanSettings = Table.select(
  writtenDailyPlanSettings.pick('version', 'mode', 'targetDate', 'dailyQuestionCount'),
)

const answeredPlan = Table.select({
  completed: Table.expression(Schema.Boolean)`
    ${writtenDailyPlans.completedQuestionCount} = ${writtenDailyPlans.targetQuestionCount}
    AND ${writtenDailyPlans.roundCompletedAt} IS NULL
  `,
})

const completedRound = Table.select({
  completed: Table.expression(Schema.Boolean)`
    ${writtenDailyPlans.targetQuestionCount} > 0
    AND ${writtenDailyPlans.completedQuestionCount} < ${writtenDailyPlans.targetQuestionCount}
  `,
})

const PathLearner = Schema.Struct({ userId: UserId, pathId: QualificationPathId })

const PlanDay = Schema.Struct({ ...PathLearner.fields, studyDay: DateTimeUtc })

export const makeDailyPlanStatements = (sql: SqlClient.SqlClient) => ({
  findPlan: SqlSchema.findOneOption({
    Request: PlanDay,
    Result: dailyPlan.Result,
    execute: ({ userId, pathId, studyDay }) => sql`
      SELECT ${dailyPlan.columns}
      FROM ${writtenDailyPlans}
      WHERE ${writtenDailyPlans.userId} = ${userId}
        AND ${writtenDailyPlans.qualificationPathId} = ${pathId}
        AND ${writtenDailyPlans.studyDay} = ${studyDay}
      LIMIT 1
    `,
  }),
  findFirstPlanOfPace: SqlSchema.findOneOption({
    Request: Schema.Struct({
      ...PathLearner.fields,
      round: LearningRoundNumber,
      settingsVersion: DailyPlanSettingsVersion,
    }),
    Result: dailyPlan.Result,
    execute: ({ userId, pathId, round, settingsVersion }) => sql`
      SELECT ${dailyPlan.columns}
      FROM ${writtenDailyPlans}
      WHERE ${writtenDailyPlans.userId} = ${userId}
        AND ${writtenDailyPlans.qualificationPathId} = ${pathId}
        AND ${writtenDailyPlans.roundNumber} = ${round}
        AND ${writtenDailyPlans.planSettingsVersion} = ${settingsVersion}
      ORDER BY ${writtenDailyPlans.studyDay}
      LIMIT 1
    `,
  }),
  findSettings: SqlSchema.findOneOption({
    Request: PathLearner,
    Result: dailyPlanSettings.Result,
    execute: ({ userId, pathId }) => sql`
      SELECT ${dailyPlanSettings.columns}
      FROM ${writtenDailyPlanSettings}
      WHERE ${writtenDailyPlanSettings.userId} = ${userId}
        AND ${writtenDailyPlanSettings.qualificationPathId} = ${pathId}
      ORDER BY ${writtenDailyPlanSettings.version} DESC
      LIMIT 1
    `,
  }),
  createPlan: SqlSchema.void({
    Request: writtenDailyPlans.insertSchema(
      'userId',
      'qualificationPathId',
      'studyDay',
      'roundNumber',
      'targetDate',
      'remainingQuestionCount',
      'targetQuestionCount',
      'planSettingsVersion',
    ),
    execute: values => sql`
      INSERT INTO ${writtenDailyPlans} ${sql.insert(values)}
      ON CONFLICT (${Table.names(
        writtenDailyPlans.userId,
        writtenDailyPlans.qualificationPathId,
        writtenDailyPlans.studyDay,
      )}) DO NOTHING
    `,
  }),
  replan: SqlSchema.void({
    Request: Schema.Struct({
      ...PlanDay.fields,
      ...writtenDailyPlans.updateSchema('targetDate', 'targetQuestionCount', 'planSettingsVersion')
        .fields,
    }),
    execute: ({ userId, pathId, studyDay, ...changes }) => sql`
      UPDATE ${writtenDailyPlans}
      SET ${sql.update(changes)}
      WHERE ${writtenDailyPlans.userId} = ${userId}
        AND ${writtenDailyPlans.qualificationPathId} = ${pathId}
        AND ${writtenDailyPlans.studyDay} = ${studyDay}
    `,
  }),
  addSettings: SqlSchema.void({
    Request: writtenDailyPlanSettings.insertSchema(
      'userId',
      'qualificationPathId',
      'version',
      'mode',
      'targetDate',
      'dailyQuestionCount',
    ),
    execute: values => sql`INSERT INTO ${writtenDailyPlanSettings} ${sql.insert(values)}`,
  }),
  countAnswer: SqlSchema.findOneOption({
    Request: PlanDay,
    Result: answeredPlan.Result,
    execute: ({ userId, pathId, studyDay }) => sql`
      UPDATE ${writtenDailyPlans}
      SET ${Table.names(writtenDailyPlans.completedQuestionCount)} = ${writtenDailyPlans.completedQuestionCount} + 1
      WHERE ${writtenDailyPlans.userId} = ${userId}
        AND ${writtenDailyPlans.qualificationPathId} = ${pathId}
        AND ${writtenDailyPlans.studyDay} = ${studyDay}
      RETURNING ${answeredPlan.columns}
    `,
  }),
  completeRound: SqlSchema.findOneOption({
    Request: PlanDay,
    Result: completedRound.Result,
    execute: ({ userId, pathId, studyDay }) => sql`
      UPDATE ${writtenDailyPlans}
      SET ${Table.names(writtenDailyPlans.roundCompletedAt)} = clock_timestamp()
      WHERE ${writtenDailyPlans.userId} = ${userId}
        AND ${writtenDailyPlans.qualificationPathId} = ${pathId}
        AND ${writtenDailyPlans.studyDay} = ${studyDay}
        AND ${writtenDailyPlans.roundCompletedAt} IS NULL
      RETURNING ${completedRound.columns}
    `,
  }),
  deletePathPlans: SqlSchema.void({
    Request: PathLearner,
    execute: ({ userId, pathId }) => sql`
      DELETE FROM ${writtenDailyPlans}
      WHERE ${writtenDailyPlans.userId} = ${userId}
        AND ${writtenDailyPlans.qualificationPathId} = ${pathId}
    `,
  }),
  deletePathSettings: SqlSchema.void({
    Request: PathLearner,
    execute: ({ userId, pathId }) => sql`
      DELETE FROM ${writtenDailyPlanSettings}
      WHERE ${writtenDailyPlanSettings.userId} = ${userId}
        AND ${writtenDailyPlanSettings.qualificationPathId} = ${pathId}
    `,
  }),
})
