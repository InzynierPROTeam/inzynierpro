import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  KnowledgeCheckFormat,
  OralKnowledgeCheckOptionId,
  OralKnowledgeCheckRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { SessionQuestionPosition } from '@inzpro/domain/modules/learning/study-session'
import {
  OralQuizCheckPosition,
  OralSessionQuizId,
} from '@inzpro/domain/modules/oral-study/oral-session-quiz'
import { OralStudySessionId } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema, type Statement } from 'effect/sql'
import { cursorQuery } from '~backend/database/CursorPagination.js'
import * as Table from '~backend/database/Table.js'
import {
  oralKnowledgeCheckOptions,
  oralKnowledgeCheckRevisions,
  oralKnowledgeChecks,
  oralQuestions,
  oralRevisions,
} from '~backend/database/tables/learning-content.js'
import {
  oralKnowledgeCheckStatistics,
  oralSessionQuizAnswerOptions,
  oralSessionQuizAnswers,
  oralSessionQuizChecks,
  oralSessionQuizOptions,
  oralSessionQuizzes,
  oralStudySessionQuestions,
  oralStudySessions,
} from '~backend/database/tables/oral-study.js'
import { KnowledgeCheckStatistics } from '~backend/modules/oral-study/domain/OralStatisticsModel.js'

const sessions = oralStudySessions.as('s')

const sessionQuestions = oralStudySessionQuestions.as('sq')

const sessionRevisions = oralRevisions.as('pr')

const currentRevisions = oralRevisions.as('current')

const checkedRevisions = oralRevisions.as('lr')

const questions = oralQuestions.as('q')

const knowledgeChecks = oralKnowledgeChecks.as('k')

const checkRevisions = oralKnowledgeCheckRevisions.as('kr')

const checkOptions = oralKnowledgeCheckOptions.as('o')

const quizzes = oralSessionQuizzes.as('z')

const quizChecks = oralSessionQuizChecks.as('c')

const quizOptions = oralSessionQuizOptions.as('qo')

const answers = oralSessionQuizAnswers.as('a')

const answerOptions = oralSessionQuizAnswerOptions.as('ao')

export const CandidateRow = Schema.Struct({
  questionId: OralQuestionId,
  sessionPosition: SessionQuestionPosition,
  oralRevisionId: OralRevisionId,
  knowledgeCheckRevisionId: OralKnowledgeCheckRevisionId,
  format: KnowledgeCheckFormat,
  prompt: Schema.NonEmptyString,
  optionId: OralKnowledgeCheckOptionId,
})

const candidateOption = Table.select({
  ...sessionQuestions.pick('questionId'),
  sessionPosition: sessionQuestions.position,
  ...sessionQuestions.pick('oralRevisionId'),
  knowledgeCheckRevisionId: checkRevisions.id,
  ...checkRevisions.pick('format', 'prompt'),
  optionId: checkOptions.id,
})

const QuizRow = Schema.Struct({
  earnedXp: LearningXp,
  id: OralSessionQuizId,
  sessionId: OralStudySessionId,
  checkCount: QuestionCount,
  answerableCount: QuestionCount,
  answeredCount: QuestionCount,
})

const quizProgress = Table.select({
  id: quizzes.id,
  sessionId: quizzes.studySessionId,
  checkCount: Table.expression(QuestionCount)`COUNT(${quizChecks.position})::integer`,
  answerableCount: Table.expression(
    QuestionCount,
  )`COUNT(${quizChecks.position}) FILTER (WHERE ${answers.position} IS NOT NULL OR ${checkRevisions.withdrawnAt} IS NULL)::integer`,
  answeredCount: Table.expression(QuestionCount)`COUNT(${answers.position})::integer`,
  earnedXp: Table.expression(LearningXp)`COALESCE(SUM(${answers.earnedXp}), 0)::integer`,
})

export const CheckRow = Schema.Struct({
  quizId: OralSessionQuizId,
  position: OralQuizCheckPosition,
  questionId: OralQuestionId,
  oralRevisionId: OralRevisionId,
  knowledgeCheckRevisionId: OralKnowledgeCheckRevisionId,
  format: KnowledgeCheckFormat,
  prompt: Schema.NonEmptyString,
  explanation: RichContent,
  isWithdrawn: Schema.Boolean,
  answerIsCorrect: Schema.NullOr(Schema.Boolean),
  earnedXp: Schema.NullOr(LearningXp),
  answeredAt: Schema.NullOr(DateTimeUtc),
})

const learnerCheck = Table.select({
  quizId: quizzes.id,
  ...quizChecks.pick('position'),
  ...sessionQuestions.pick('questionId'),
  ...quizChecks.pick('oralRevisionId', 'knowledgeCheckRevisionId'),
  ...checkRevisions.pick('format', 'prompt', 'explanation'),
  isWithdrawn: Table.expression(Schema.Boolean)`${checkRevisions.withdrawnAt} IS NOT NULL`,
  answerIsCorrect: answers.isCorrect,
  ...answers.pick('answeredAt', 'earnedXp'),
})

export const OptionRow = Schema.Struct({
  position: OralQuizCheckPosition,
  id: OralKnowledgeCheckOptionId,
  text: Schema.NonEmptyString,
  isCorrect: Schema.Boolean,
  isSelected: Schema.Boolean,
})

const presentedOption = Table.select({
  ...quizOptions.pick('position'),
  id: quizOptions.optionId,
  ...checkOptions.pick('text', 'isCorrect'),
  isSelected: Table.expression(Schema.Boolean)`${answerOptions.optionId} IS NOT NULL`,
})

const offeredFormat = Table.select(checkRevisions.pick('format'))

const incorrectAnswer = Table.select(oralSessionQuizAnswers.pick('position'))

const insertedQuiz = Table.select(oralSessionQuizzes.pick('id'))

const LearnerSession = Schema.Struct({
  userId: UserId,
  pathId: QualificationPathId,
  sessionId: OralStudySessionId,
})

export const makeSessionQuizStatements = (sql: SqlClient.SqlClient) => {
  const compatibleChecks = sql`
    FROM ${sessionQuestions}
    JOIN ${sessionRevisions} ON ${sessionRevisions.id} = ${sessionQuestions.oralRevisionId}
      AND ${sessionRevisions.withdrawnAt} IS NULL
    JOIN ${questions} ON ${questions.id} = ${sessionQuestions.questionId}
    JOIN ${currentRevisions} ON ${currentRevisions.id} = ${questions.currentRevisionId}
      AND ${currentRevisions.withdrawnAt} IS NULL
      AND ${currentRevisions.substantiveRevisionId} = ${sessionRevisions.substantiveRevisionId}
    JOIN ${knowledgeChecks} ON ${knowledgeChecks.questionId} = ${sessionQuestions.questionId}
    JOIN ${checkRevisions} ON ${checkRevisions.id} = ${knowledgeChecks.currentRevisionId}
      AND ${checkRevisions.publishedAt} IS NOT NULL
      AND ${checkRevisions.withdrawnAt} IS NULL
    JOIN ${checkedRevisions} ON ${checkedRevisions.id} = ${checkRevisions.oralRevisionId}
      AND ${checkedRevisions.substantiveRevisionId} = ${sessionRevisions.substantiveRevisionId}
  `

  const selectLearnerChecks = (
    { userId, pathId, sessionId }: typeof LearnerSession.Encoded,
    conditions: ReadonlyArray<Statement.Fragment>,
    ordering: Statement.Fragment,
    limit: number,
  ) => sql`
    SELECT ${learnerCheck.columns}
    FROM ${quizzes}
    JOIN ${sessions} ON ${sessions.id} = ${quizzes.studySessionId}
    JOIN ${quizChecks} ON ${quizChecks.quizId} = ${quizzes.id}
    JOIN ${sessionQuestions} ON ${sessionQuestions.studySessionId} = ${quizChecks.studySessionId}
      AND ${sessionQuestions.position} = ${quizChecks.sessionPosition}
    JOIN ${checkRevisions} ON ${checkRevisions.id} = ${quizChecks.knowledgeCheckRevisionId}
    LEFT JOIN ${answers} ON ${answers.quizId} = ${quizChecks.quizId}
      AND ${answers.position} = ${quizChecks.position}
    WHERE ${sql.and([
      sql`${quizzes.studySessionId} = ${sessionId}`,
      sql`${sessions.userId} = ${userId}`,
      sql`${sessions.qualificationPathId} = ${pathId}`,
      ...conditions,
    ])}
    ORDER BY ${ordering}
    LIMIT ${limit}
  `

  return {
    paginateChecks: cursorQuery(sql, {
      Request: LearnerSession,
      Result: CheckRow,
      key: Schema.Struct({ position: OralQuizCheckPosition }),
      order: [['position', quizChecks.position, 'asc']],
      rows: (session, window) =>
        selectLearnerChecks(session, [window.after], window.orderBy, window.limit),
    }),
    findCheck: SqlSchema.findOneOption({
      Request: Schema.Struct({ ...LearnerSession.fields, position: OralQuizCheckPosition }),
      Result: CheckRow,
      execute: ({ position, ...session }) =>
        selectLearnerChecks(
          session,
          [sql`${quizChecks.position} = ${position}`],
          sql`${quizChecks.position}`,
          1,
        ),
    }),
    findOptions: SqlSchema.findAll({
      Request: Schema.Struct({
        quizId: OralSessionQuizId,
        positions: Schema.Array(OralQuizCheckPosition),
      }),
      Result: OptionRow,
      execute: ({ quizId, positions }) => sql`
        SELECT ${presentedOption.columns}
        FROM ${quizOptions}
        JOIN ${checkOptions} ON ${checkOptions.id} = ${quizOptions.optionId}
        LEFT JOIN ${answerOptions} ON ${answerOptions.quizId} = ${quizOptions.quizId}
          AND ${answerOptions.position} = ${quizOptions.position}
          AND ${answerOptions.optionId} = ${quizOptions.optionId}
        WHERE ${quizOptions.quizId} = ${quizId}
          AND ${quizOptions.position} IN ${sql.in(positions)}
        ORDER BY ${quizOptions.position}, ${quizOptions.optionPosition}
      `,
    }),
    findIncorrectAnswer: SqlSchema.findOneOption({
      Request: OralSessionQuizId,
      Result: incorrectAnswer.Result,
      execute: quizId => sql`
        SELECT ${incorrectAnswer.columns}
        FROM ${oralSessionQuizAnswers}
        WHERE ${oralSessionQuizAnswers.quizId} = ${quizId}
          AND NOT ${oralSessionQuizAnswers.isCorrect}
        LIMIT 1
      `,
    }),
    findAvailableFormats: SqlSchema.findAll({
      Request: OralStudySessionId,
      Result: offeredFormat.Result,
      execute: sessionId => sql`
        SELECT DISTINCT ${offeredFormat.columns}
        ${compatibleChecks}
        WHERE ${sessionQuestions.studySessionId} = ${sessionId}
        ORDER BY ${checkRevisions.format}
      `,
    }),
    findCandidates: SqlSchema.findAll({
      Request: Schema.Struct({
        sessionId: OralStudySessionId,
        formats: Schema.NonEmptyArray(KnowledgeCheckFormat),
      }),
      Result: CandidateRow,
      execute: ({ sessionId, formats }) => sql`
        SELECT ${candidateOption.columns}
        ${compatibleChecks}
        JOIN ${checkOptions} ON ${checkOptions.knowledgeCheckRevisionId} = ${checkRevisions.id}
        WHERE ${sessionQuestions.studySessionId} = ${sessionId}
          AND ${checkRevisions.format} IN ${sql.in(formats)}
        ORDER BY ${checkRevisions.id}, ${checkOptions.optionPosition}
      `,
    }),
    findQuiz: SqlSchema.findOneOption({
      Request: LearnerSession,
      Result: QuizRow,
      execute: ({ userId, pathId, sessionId }) => sql`
        SELECT ${quizProgress.columns}
        FROM ${quizzes}
        JOIN ${sessions} ON ${sessions.id} = ${quizzes.studySessionId}
        JOIN ${quizChecks} ON ${quizChecks.quizId} = ${quizzes.id}
        JOIN ${checkRevisions} ON ${checkRevisions.id} = ${quizChecks.knowledgeCheckRevisionId}
        LEFT JOIN ${answers} ON ${answers.quizId} = ${quizChecks.quizId}
          AND ${answers.position} = ${quizChecks.position}
        WHERE ${quizzes.studySessionId} = ${sessionId}
          AND ${sessions.userId} = ${userId}
          AND ${sessions.qualificationPathId} = ${pathId}
        GROUP BY ${quizzes.id}
        LIMIT 1
      `,
    }),
    findQuizFormats: SqlSchema.findAll({
      Request: OralSessionQuizId,
      Result: offeredFormat.Result,
      execute: quizId => sql`
        SELECT DISTINCT ${offeredFormat.columns}
        FROM ${quizChecks}
        JOIN ${checkRevisions} ON ${checkRevisions.id} = ${quizChecks.knowledgeCheckRevisionId}
        WHERE ${quizChecks.quizId} = ${quizId}
        ORDER BY ${checkRevisions.format}
      `,
    }),
    findCheckStatistics: SqlSchema.findAll({
      Request: OralKnowledgeCheckRevisionId,
      Result: KnowledgeCheckStatistics,
      execute: knowledgeCheckRevisionId => sql`
        SELECT ${Table.names(
          oralKnowledgeCheckStatistics.studyDay,
          oralKnowledgeCheckStatistics.answerCount,
          oralKnowledgeCheckStatistics.correctCount,
        )}
        FROM ${oralKnowledgeCheckStatistics}
        WHERE ${oralKnowledgeCheckStatistics.knowledgeCheckRevisionId} = ${knowledgeCheckRevisionId}
        ORDER BY ${oralKnowledgeCheckStatistics.studyDay}
      `,
    }),
    addQuiz: SqlSchema.findOne({
      Request: oralSessionQuizzes.insertSchema('studySessionId'),
      Result: insertedQuiz.Result,
      execute: values => sql`
        INSERT INTO ${oralSessionQuizzes} ${sql.insert(values)}
        RETURNING ${insertedQuiz.columns}
      `,
    }),
    addChecks: SqlSchema.void({
      Request: Schema.NonEmptyArray(
        oralSessionQuizChecks.insertSchema(
          'quizId',
          'position',
          'studySessionId',
          'sessionPosition',
          'oralRevisionId',
          'knowledgeCheckRevisionId',
        ),
      ),
      execute: rows => sql`INSERT INTO ${oralSessionQuizChecks} ${sql.insert(rows)}`,
    }),
    addOptions: SqlSchema.void({
      Request: Schema.NonEmptyArray(
        oralSessionQuizOptions.insertSchema(
          'quizId',
          'position',
          'knowledgeCheckRevisionId',
          'optionPosition',
          'optionId',
        ),
      ),
      execute: rows => sql`INSERT INTO ${oralSessionQuizOptions} ${sql.insert(rows)}`,
    }),
    addAnswer: SqlSchema.void({
      Request: oralSessionQuizAnswers.insertSchema(
        'quizId',
        'position',
        'isCorrect',
        'answeredAt',
        'earnedXp',
      ),
      execute: values => sql`INSERT INTO ${oralSessionQuizAnswers} ${sql.insert(values)}`,
    }),
    storeAnswerXp: SqlSchema.void({
      Request: oralSessionQuizAnswers.insertSchema('quizId', 'position', 'earnedXp'),
      execute: ({ quizId, position, earnedXp }) => sql`
        UPDATE ${oralSessionQuizAnswers}
        SET ${Table.names(oralSessionQuizAnswers.earnedXp)} = ${earnedXp}
        WHERE ${oralSessionQuizAnswers.quizId} = ${quizId}
          AND ${oralSessionQuizAnswers.position} = ${position}
      `,
    }),
    addAnswerOptions: SqlSchema.void({
      Request: Schema.NonEmptyArray(
        oralSessionQuizAnswerOptions.insertSchema('quizId', 'position', 'optionId'),
      ),
      execute: rows => sql`INSERT INTO ${oralSessionQuizAnswerOptions} ${sql.insert(rows)}`,
    }),
    addCheckStatistic: SqlSchema.void({
      Request: Schema.Struct({
        knowledgeCheckRevisionId: OralKnowledgeCheckRevisionId,
        studyDay: DateTimeUtc,
        correctCount: Schema.Int,
      }),
      execute: ({ knowledgeCheckRevisionId, studyDay, correctCount }) => sql`
        INSERT INTO ${oralKnowledgeCheckStatistics} (${Table.names(
          oralKnowledgeCheckStatistics.knowledgeCheckRevisionId,
          oralKnowledgeCheckStatistics.studyDay,
          oralKnowledgeCheckStatistics.answerCount,
          oralKnowledgeCheckStatistics.correctCount,
        )})
        VALUES (${knowledgeCheckRevisionId}, ${studyDay}, 1, ${correctCount})
        ON CONFLICT (${Table.names(
          oralKnowledgeCheckStatistics.knowledgeCheckRevisionId,
          oralKnowledgeCheckStatistics.studyDay,
        )}) DO UPDATE
        SET ${Table.names(oralKnowledgeCheckStatistics.answerCount)} = ${oralKnowledgeCheckStatistics.answerCount} + 1,
          ${Table.names(oralKnowledgeCheckStatistics.correctCount)} = ${oralKnowledgeCheckStatistics.correctCount} + ${oralKnowledgeCheckStatistics.as('excluded').correctCount}
      `,
    }),
  }
}
