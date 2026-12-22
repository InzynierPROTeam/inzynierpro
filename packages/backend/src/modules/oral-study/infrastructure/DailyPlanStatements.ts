import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { DailyPlanSettingsVersion } from '@inzpro/domain/modules/daily-plan/daily-plan'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import { oralDailyPlans, oralDailyPlanSettings } from '~backend/database/tables/oral-study.js'
import { LearningRoundNumber } from '~backend/modules/learning/domain/LearningRoundModel.js'

const dailyPlan = Table.select({
  ...oralDailyPlans.pick('studyDay'),
  round: oralDailyPlans.roundNumber,
  ...oralDailyPlans.pick(
    'targetDate',
    'remainingQuestionCount',
    'targetQuestionCount',
    'completedQuestionCount',
  ),
  settingsVersion: oralDailyPlans.planSettingsVersion,
  ...oralDailyPlans.pick('roundCompletedAt'),
})

export const dailyPlanSettings = Table.select(
  oralDailyPlanSettings.pick('version', 'mode', 'targetDate', 'dailyQuestionCount'),
)

const answeredPlan = Table.select({
  completed: Table.expression(Schema.Boolean)`
    ${oralDailyPlans.completedQuestionCount} = ${oralDailyPlans.targetQuestionCount}
    AND ${oralDailyPlans.roundCompletedAt} IS NULL
  `,
})

const completedRound = Table.select({
  completed: Table.expression(Schema.Boolean)`
    ${oralDailyPlans.targetQuestionCount} > 0
    AND ${oralDailyPlans.completedQuestionCount} < ${oralDailyPlans.targetQuestionCount}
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
      FROM ${oralDailyPlans}
      WHERE ${oralDailyPlans.userId} = ${userId}
        AND ${oralDailyPlans.qualificationPathId} = ${pathId}
        AND ${oralDailyPlans.studyDay} = ${studyDay}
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
      FROM ${oralDailyPlans}
      WHERE ${oralDailyPlans.userId} = ${userId}
        AND ${oralDailyPlans.qualificationPathId} = ${pathId}
        AND ${oralDailyPlans.roundNumber} = ${round}
        AND ${oralDailyPlans.planSettingsVersion} = ${settingsVersion}
      ORDER BY ${oralDailyPlans.studyDay}
      LIMIT 1
    `,
  }),
  findSettings: SqlSchema.findOneOption({
    Request: PathLearner,
    Result: dailyPlanSettings.Result,
    execute: ({ userId, pathId }) => sql`
      SELECT ${dailyPlanSettings.columns}
      FROM ${oralDailyPlanSettings}
      WHERE ${oralDailyPlanSettings.userId} = ${userId}
        AND ${oralDailyPlanSettings.qualificationPathId} = ${pathId}
      ORDER BY ${oralDailyPlanSettings.version} DESC
      LIMIT 1
    `,
  }),
  createPlan: SqlSchema.void({
    Request: oralDailyPlans.insertSchema(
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
      INSERT INTO ${oralDailyPlans} ${sql.insert(values)}
      ON CONFLICT (${Table.names(
        oralDailyPlans.userId,
        oralDailyPlans.qualificationPathId,
        oralDailyPlans.studyDay,
      )}) DO NOTHING
    `,
  }),
  replan: SqlSchema.void({
    Request: Schema.Struct({
      ...PlanDay.fields,
      ...oralDailyPlans.updateSchema('targetDate', 'targetQuestionCount', 'planSettingsVersion')
        .fields,
    }),
    execute: ({ userId, pathId, studyDay, ...changes }) => sql`
      UPDATE ${oralDailyPlans}
      SET ${sql.update(changes)}
      WHERE ${oralDailyPlans.userId} = ${userId}
        AND ${oralDailyPlans.qualificationPathId} = ${pathId}
        AND ${oralDailyPlans.studyDay} = ${studyDay}
    `,
  }),
  addSettings: SqlSchema.void({
    Request: oralDailyPlanSettings.insertSchema(
      'userId',
      'qualificationPathId',
      'version',
      'mode',
      'targetDate',
      'dailyQuestionCount',
    ),
    execute: values => sql`INSERT INTO ${oralDailyPlanSettings} ${sql.insert(values)}`,
  }),
  countAnswer: SqlSchema.findOneOption({
    Request: PlanDay,
    Result: answeredPlan.Result,
    execute: ({ userId, pathId, studyDay }) => sql`
      UPDATE ${oralDailyPlans}
      SET ${Table.names(oralDailyPlans.completedQuestionCount)} = ${oralDailyPlans.completedQuestionCount} + 1
      WHERE ${oralDailyPlans.userId} = ${userId}
        AND ${oralDailyPlans.qualificationPathId} = ${pathId}
        AND ${oralDailyPlans.studyDay} = ${studyDay}
      RETURNING ${answeredPlan.columns}
    `,
  }),
  completeRound: SqlSchema.findOneOption({
    Request: PlanDay,
    Result: completedRound.Result,
    execute: ({ userId, pathId, studyDay }) => sql`
      UPDATE ${oralDailyPlans}
      SET ${Table.names(oralDailyPlans.roundCompletedAt)} = clock_timestamp()
      WHERE ${oralDailyPlans.userId} = ${userId}
        AND ${oralDailyPlans.qualificationPathId} = ${pathId}
        AND ${oralDailyPlans.studyDay} = ${studyDay}
        AND ${oralDailyPlans.roundCompletedAt} IS NULL
      RETURNING ${completedRound.columns}
    `,
  }),
  deletePathPlans: SqlSchema.void({
    Request: PathLearner,
    execute: ({ userId, pathId }) => sql`
      DELETE FROM ${oralDailyPlans}
      WHERE ${oralDailyPlans.userId} = ${userId}
        AND ${oralDailyPlans.qualificationPathId} = ${pathId}
    `,
  }),
  deletePathSettings: SqlSchema.void({
    Request: PathLearner,
    execute: ({ userId, pathId }) => sql`
      DELETE FROM ${oralDailyPlanSettings}
      WHERE ${oralDailyPlanSettings.userId} = ${userId}
        AND ${oralDailyPlanSettings.qualificationPathId} = ${pathId}
    `,
  }),
})
