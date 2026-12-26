import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { DailyPlanSettingsVersion } from '@inzpro/domain/modules/daily-plan/daily-plan'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { dailyPlans, dailyPlanSettings } from '~backend/database/tables/learning.js'
import { studyDayColumn } from '~backend/runtime/database/StudyDayColumn.js'
import * as Table from '~backend/runtime/database/Table.js'

import { LearningRoundNumber } from '../../domain/LearningRound.js'

const plan = Table.select({
  ...dailyPlans.pick('studyDay'),
  round: dailyPlans.roundNumber,
  ...dailyPlans.pick(
    'targetDate',
    'remainingQuestionCount',
    'targetQuestionCount',
    'completedQuestionCount',
  ),
  settingsVersion: dailyPlans.planSettingsVersion,
  ...dailyPlans.pick('roundCompletedAt'),
})

export const settingsSelection = Table.select(
  dailyPlanSettings.pick('version', 'mode', 'targetDate', 'dailyQuestionCount'),
)

const PlanKey = Schema.Struct({ userId: UserId, pathId: QualificationPathId, part: ExamPart })

const PlanDay = Schema.Struct({ ...PlanKey.fields, studyDay: studyDayColumn })

export const makeDailyPlanStatements = (sql: SqlClient.SqlClient) => {
  const ofKey = ({ userId, pathId, part }: typeof PlanKey.Encoded) => sql`
    ${dailyPlans.userId} = ${userId}
    AND ${dailyPlans.qualificationPathId} = ${pathId}
    AND ${dailyPlans.examPart} = ${part}
  `

  const settingsOfKey = ({ userId, pathId, part }: typeof PlanKey.Encoded) => sql`
    ${dailyPlanSettings.userId} = ${userId}
    AND ${dailyPlanSettings.qualificationPathId} = ${pathId}
    AND ${dailyPlanSettings.examPart} = ${part}
  `

  return {
    findPlan: SqlSchema.findOneOption({
      Request: PlanDay,
      Result: plan.Result,
      execute: ({ studyDay, ...key }) => sql`
        SELECT ${plan.columns}
        FROM ${dailyPlans}
        WHERE ${ofKey(key)}
          AND ${dailyPlans.studyDay} = ${studyDay}
        LIMIT 1
      `,
    }),
    findFirstPlanOfPace: SqlSchema.findOneOption({
      Request: Schema.Struct({
        ...PlanKey.fields,
        round: LearningRoundNumber,
        settingsVersion: DailyPlanSettingsVersion,
      }),
      Result: plan.Result,
      execute: ({ round, settingsVersion, ...key }) => sql`
        SELECT ${plan.columns}
        FROM ${dailyPlans}
        WHERE ${ofKey(key)}
          AND ${dailyPlans.roundNumber} = ${round}
          AND ${dailyPlans.planSettingsVersion} = ${settingsVersion}
        ORDER BY ${dailyPlans.studyDay}
        LIMIT 1
      `,
    }),
    findSettings: SqlSchema.findOneOption({
      Request: PlanKey,
      Result: settingsSelection.Result,
      execute: key => sql`
        SELECT ${settingsSelection.columns}
        FROM ${dailyPlanSettings}
        WHERE ${settingsOfKey(key)}
        ORDER BY ${dailyPlanSettings.version} DESC
        LIMIT 1
      `,
    }),
    createPlan: SqlSchema.void({
      Request: dailyPlans.insertSchema(
        'userId',
        'qualificationPathId',
        'examPart',
        'studyDay',
        'roundNumber',
        'targetDate',
        'remainingQuestionCount',
        'targetQuestionCount',
        'planSettingsVersion',
      ),
      execute: values => sql`
        INSERT INTO ${dailyPlans} ${sql.insert(values)}
        ON CONFLICT (${Table.names(
          dailyPlans.userId,
          dailyPlans.qualificationPathId,
          dailyPlans.examPart,
          dailyPlans.studyDay,
        )}) DO NOTHING
      `,
    }),
    replan: SqlSchema.void({
      Request: Schema.Struct({
        ...PlanDay.fields,
        ...dailyPlans.updateSchema('targetDate', 'targetQuestionCount', 'planSettingsVersion')
          .fields,
      }),
      execute: ({ userId, pathId, part, studyDay, ...changes }) => sql`
        UPDATE ${dailyPlans}
        SET ${sql.update(changes)}
        WHERE ${ofKey({ userId, pathId, part })}
          AND ${dailyPlans.studyDay} = ${studyDay}
      `,
    }),
    addSettings: SqlSchema.void({
      Request: dailyPlanSettings.insertSchema(
        'userId',
        'qualificationPathId',
        'examPart',
        'version',
        'mode',
        'targetDate',
        'dailyQuestionCount',
      ),
      execute: values => sql`INSERT INTO ${dailyPlanSettings} ${sql.insert(values)}`,
    }),
    countAnswer: SqlSchema.findOneOption({
      Request: PlanDay,
      Result: plan.Result,
      execute: ({ studyDay, ...key }) => sql`
        UPDATE ${dailyPlans}
        SET ${Table.names(dailyPlans.completedQuestionCount)} = ${dailyPlans.completedQuestionCount} + 1
        WHERE ${ofKey(key)}
          AND ${dailyPlans.studyDay} = ${studyDay}
        RETURNING ${plan.columns}
      `,
    }),
    completeRound: SqlSchema.findOneOption({
      Request: Schema.Struct({ ...PlanDay.fields, completedAt: DateTimeUtc }),
      Result: plan.Result,
      execute: ({ studyDay, completedAt, ...key }) => sql`
        UPDATE ${dailyPlans}
        SET ${Table.names(dailyPlans.roundCompletedAt)} = ${completedAt}
        WHERE ${ofKey(key)}
          AND ${dailyPlans.studyDay} = ${studyDay}
          AND ${dailyPlans.roundCompletedAt} IS NULL
        RETURNING ${plan.columns}
      `,
    }),
    deletePlans: SqlSchema.void({
      Request: PlanKey,
      execute: key => sql`
        DELETE FROM ${dailyPlans}
        WHERE ${ofKey(key)}
      `,
    }),
    deleteSettings: SqlSchema.void({
      Request: PlanKey,
      execute: key => sql`
        DELETE FROM ${dailyPlanSettings}
        WHERE ${settingsOfKey(key)}
      `,
    }),
  }
}
