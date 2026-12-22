import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import { writtenAnswerCount } from '@inzpro/domain/modules/learning-content/question-draft'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  ExamBlueprintId,
  ExamBlueprintVersion,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import {
  AttemptQuestionPosition,
  finishedAttempt,
  MockExamAttemptId,
  unfinishedAttemptStatuses,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import {
  pathQuestions,
  questionAnswers,
  questionRevisions,
  writtenQuestions,
} from '~backend/database/tables/learning-content.js'
import {
  examBlueprintSections,
  examBlueprintVersions,
  mockExamAttemptAnswerOptions,
  mockExamAttemptPauses,
  mockExamAttemptQuestions,
  mockExamAttempts,
  mockExamAttemptSectionResults,
} from '~backend/database/tables/mock-exams.js'
import {
  writtenFavoriteQuestions,
  writtenQuestionNotes,
} from '~backend/database/tables/written-study.js'
import { cursorQuery } from '~backend/database/CursorPagination.js'

const attempts = mockExamAttempts.as('a')

const retries = mockExamAttempts.as('retry')

const attemptQuestions = mockExamAttemptQuestions.as('q')

const options = mockExamAttemptAnswerOptions.as('o')

const sectionResults = mockExamAttemptSectionResults.as('sr')

const versions = examBlueprintVersions.as('v')

const sections = examBlueprintSections.as('s')

const questions = writtenQuestions.as('w')

const revisions = questionRevisions.as('r')

const answers = questionAnswers.as('qa')

const paths = pathQuestions.as('pq')

const favorites = writtenFavoriteQuestions.as('f')

const notes = writtenQuestionNotes.as('n')

export const attemptSummary = Table.select(
  attempts.pick(
    'retryOf',
    'earnedXp',
    'id',
    'status',
    'startedAt',
    'finishedAt',
    'endReason',
    'correctCount',
    'incorrectCount',
    'unansweredCount',
    'percent',
    'passed',
    'activeSeconds',
    'pauseCount',
    'pauseSeconds',
  ),
)

const attemptBlueprint = Table.select(attempts.pick('blueprintId', 'blueprintVersion'))

const retriedCandidate = Table.select({
  section: attemptQuestions.sectionPosition,
  ...attemptQuestions.pick('questionId'),
  questionRevisionId: revisions.id,
})

const RetryCandidate = Schema.Struct({
  ...retriedCandidate.Result.fields,
  ...attemptBlueprint.Result.fields,
})

const passedAttempt = Table.select({})

const attemptScore = Table.select({
  isRetry: Table.expression(Schema.Boolean)`${attempts.retryOf} IS NOT NULL`,
  blueprintPassThreshold: versions.passThreshold,
  questionCount: Table.expression(QuestionCount)`COUNT(${attemptQuestions.position})::integer`,
  total: Table.expression(
    QuestionCount,
  )`COUNT(${attemptQuestions.position}) FILTER (WHERE ${revisions.withdrawnAt} IS NULL)::integer`,
  correct: Table.expression(
    QuestionCount,
  )`COUNT(${attemptQuestions.position}) FILTER (WHERE ${answers.isCorrect} AND ${revisions.withdrawnAt} IS NULL)::integer`,
  unanswered: Table.expression(
    QuestionCount,
  )`COUNT(${attemptQuestions.position}) FILTER (WHERE ${attemptQuestions.selectedAnswerId} IS NULL AND ${revisions.withdrawnAt} IS NULL)::integer`,
  withdrawn: Table.expression(
    QuestionCount,
  )`COUNT(${attemptQuestions.position}) FILTER (WHERE ${revisions.withdrawnAt} IS NOT NULL)::integer`,
})

const sectionScore = Table.select({
  ...sections.pick('position', 'name'),
  questionCount: Table.expression(
    QuestionCount,
  )`COUNT(${attemptQuestions.position}) FILTER (WHERE ${revisions.withdrawnAt} IS NULL)::integer`,
  correct: Table.expression(
    QuestionCount,
  )`COUNT(${attemptQuestions.position}) FILTER (WHERE ${answers.isCorrect} AND ${revisions.withdrawnAt} IS NULL)::integer`,
})

export const storedSection = Table.select({
  ...sectionResults.pick('attemptId'),
  ...sections.pick('position', 'name'),
  questionCount: sectionResults.questionCount,
  correct: sectionResults.correctCount,
})

const attemptSection = Table.select({
  ...sections.pick('position', 'name'),
  questionCount: Table.expression(QuestionCount)`COUNT(${attemptQuestions.position})::integer`,
})

const questionState = Table.select({
  ...attemptQuestions.pick('position'),
  isAnswered: Table.expression(Schema.Boolean)`${attemptQuestions.selectedAnswerId} IS NOT NULL`,
  ...attemptQuestions.pick('isFlagged'),
})

const attemptPause = Table.select(mockExamAttemptPauses.pick('pausedAt', 'endedAt'))

const attemptStatus = Table.select(mockExamAttempts.pick('status'))

const latestAttempt = Table.select(attempts.pick('id'))

const attemptClock = Table.select({
  ...attempts.pick('status', 'startedAt'),
  durationMinutes: versions.durationMinutes,
})

const finalAnswer = Table.select({
  ...attemptQuestions.pick('position', 'questionId', 'questionRevisionId'),
  answerId: Table.expression(QuestionAnswerId)`${attemptQuestions.selectedAnswerId}`,
  isCorrect: answers.isCorrect,
  goalVersion: attempts.userExamGoalVersion,
})

export const questionRecord = Table.select({
  ...attemptQuestions.pick('position'),
  section: attemptQuestions.sectionPosition,
  ...attemptQuestions.pick('questionId', 'questionRevisionId'),
  body: revisions.body,
  isWithdrawn: Table.expression(
    Schema.Boolean,
  )`COALESCE(${attemptQuestions.scoredWithdrawn}, ${revisions.withdrawnAt} IS NOT NULL)`,
  ...attemptQuestions.pick('selectedAnswerId', 'isFlagged', 'version'),
  answerId: answers.id,
  answerText: answers.text,
})

const reviewRecord = Table.select({
  ...attemptQuestions.pick('position'),
  correctAnswerId: answers.id,
  explanation: revisions.explanation,
  isFavorite: Table.expression(Schema.Boolean)`EXISTS (
    SELECT 1
    FROM ${favorites}
    WHERE ${favorites.userId} = ${attempts.userId}
      AND ${favorites.questionId} = ${attemptQuestions.questionId}
  )`,
  noteText: Table.nullable(notes.body),
  noteUpdatedAt: Table.nullable(notes.updatedAt),
  refersToEarlierWording: Table.expression(
    Schema.Boolean,
  )`COALESCE(${notes.questionRevisionId} <> ${attemptQuestions.questionRevisionId}, false)`,
})

const PathAttempts = Schema.Struct({ userId: UserId, pathId: QualificationPathId })

const PathAttempt = Schema.Struct({ ...PathAttempts.fields, attemptId: MockExamAttemptId })

export const makeAttemptStatements = (sql: SqlClient.SqlClient) => {
  const retryableQuestions = sql`
    FROM ${attemptQuestions}
    JOIN ${questions} ON ${questions.id} = ${attemptQuestions.questionId}
    JOIN ${revisions} ON ${revisions.id} = ${questions.currentRevisionId}
    LEFT JOIN ${answers} ON ${answers.id} = ${attemptQuestions.selectedAnswerId}
    WHERE ${attemptQuestions.attemptId} = ${attempts.id}
      AND ${attempts.status} = ${finishedAttempt}
      AND (
        ${attempts.passed} IS FALSE
        OR (${attempts.retryOf} IS NOT NULL AND ${attempts.passed} IS NULL)
      )
      AND ${attemptQuestions.scoredWithdrawn} IS NOT TRUE
      AND ${revisions.publishedAt} IS NOT NULL
      AND ${revisions.withdrawnAt} IS NULL
      AND ${answers.isCorrect} IS NOT TRUE
      AND EXISTS (
        SELECT 1
        FROM ${paths}
        WHERE ${paths.qualificationPathId} = ${attempts.qualificationPathId}
          AND ${paths.questionId} = ${questions.id}
      )
      AND NOT EXISTS (
        SELECT 1
        FROM ${retries}
        WHERE ${retries.retryOf} = ${attempts.id}
          AND ${retries.status} = ${finishedAttempt}
      )
  `

  const attemptDetails = Table.select({
    ...attempts.pick(
      'retryOf',
      'earnedXp',
      'id',
      'status',
      'startedAt',
      'finishedAt',
      'endReason',
      'correctCount',
      'incorrectCount',
      'unansweredCount',
      'percent',
      'passed',
      'activeSeconds',
      'pauseCount',
      'pauseSeconds',
      'blueprintId',
      'blueprintVersion',
    ),
    durationMinutes: versions.durationMinutes,
    blueprintPassThreshold: versions.passThreshold,
    questionCount: Table.expression(QuestionCount)`question_totals.question_count`,
    retryQuestionCount: Table.expression(
      QuestionCount,
    )`SELECT COUNT(*)::integer ${retryableQuestions}`,
  })

  return {
    paginateHistory: cursorQuery(sql, {
      Request: PathAttempts,
      Result: attemptSummary.Result,
      key: Schema.Struct({ startedAt: DateTimeUtc, id: MockExamAttemptId }),
      order: [
        ['startedAt', attempts.startedAt, 'desc'],
        ['id', attempts.id, 'desc'],
      ],
      rows: ({ userId, pathId }, window) => sql`
        SELECT ${attemptSummary.columns}
        FROM ${attempts}
        WHERE ${attempts.userId} = ${userId}
          AND ${attempts.qualificationPathId} = ${pathId}
          AND ${attempts.status} = ${finishedAttempt}
          AND ${window.after}
        ORDER BY ${window.orderBy}
        LIMIT ${window.limit}
      `,
    }),
    paginateReview: cursorQuery(sql, {
      Request: PathAttempt,
      Result: reviewRecord.Result,
      key: Schema.Struct({ position: AttemptQuestionPosition }),
      order: [['position', attemptQuestions.position, 'asc']],
      rows: ({ userId, pathId, attemptId }, window) => sql`
        SELECT ${reviewRecord.columns}
        FROM ${attempts}
        JOIN ${attemptQuestions} ON ${attemptQuestions.attemptId} = ${attempts.id}
        JOIN ${revisions} ON ${revisions.id} = ${attemptQuestions.questionRevisionId}
        JOIN ${answers} ON ${answers.questionRevisionId} = ${revisions.id}
          AND ${answers.isCorrect}
        LEFT JOIN ${notes} ON ${notes.userId} = ${attempts.userId}
          AND ${notes.questionId} = ${attemptQuestions.questionId}
        WHERE ${attempts.id} = ${attemptId}
          AND ${attempts.userId} = ${userId}
          AND ${attempts.qualificationPathId} = ${pathId}
          AND ${attempts.status} = 'finished'
          AND ${window.after}
        ORDER BY ${window.orderBy}
        LIMIT ${window.limit}
      `,
    }),
    findRetryCandidates: SqlSchema.findAll({
      Request: PathAttempt,
      Result: RetryCandidate,
      execute: ({ userId, pathId, attemptId }) => sql`
        SELECT ${attemptBlueprint.columns}, candidate.*
        FROM ${attempts}
        CROSS JOIN LATERAL (
          SELECT ${attemptQuestions.position}, ${retriedCandidate.columns}
          ${retryableQuestions}
        ) candidate
        WHERE ${attempts.id} = ${attemptId}
          AND ${attempts.userId} = ${userId}
          AND ${attempts.qualificationPathId} = ${pathId}
        ORDER BY candidate.position
      `,
    }),
    findFifthPassedAttempt: SqlSchema.findOneOption({
      Request: PathAttempts,
      Result: passedAttempt.Result,
      execute: ({ userId, pathId }) => sql`
        SELECT 1
        FROM ${attempts}
        WHERE ${attempts.userId} = ${userId}
          AND ${attempts.qualificationPathId} = ${pathId}
          AND ${attempts.retryOf} IS NULL
          AND ${attempts.passed} IS TRUE
        LIMIT 1
        OFFSET 4
      `,
    }),
    findScore: SqlSchema.findOneOption({
      Request: PathAttempt,
      Result: attemptScore.Result,
      execute: ({ userId, pathId, attemptId }) => sql`
        SELECT ${attemptScore.columns}
        FROM ${attempts}
        JOIN ${versions} ON ${versions.blueprintId} = ${attempts.blueprintId}
          AND ${versions.version} = ${attempts.blueprintVersion}
        JOIN ${attemptQuestions} ON ${attemptQuestions.attemptId} = ${attempts.id}
        JOIN ${revisions} ON ${revisions.id} = ${attemptQuestions.questionRevisionId}
        LEFT JOIN ${answers} ON ${answers.id} = ${attemptQuestions.selectedAnswerId}
        WHERE ${attempts.id} = ${attemptId}
          AND ${attempts.userId} = ${userId}
          AND ${attempts.qualificationPathId} = ${pathId}
        GROUP BY ${attempts.id}, ${versions.passThreshold}
      `,
    }),
    findSectionScores: SqlSchema.findAll({
      Request: MockExamAttemptId,
      Result: sectionScore.Result,
      execute: attemptId => sql`
        SELECT ${sectionScore.columns}
        FROM ${attempts}
        JOIN ${sections} ON ${sections.blueprintId} = ${attempts.blueprintId}
          AND ${sections.version} = ${attempts.blueprintVersion}
        JOIN ${attemptQuestions} ON ${attemptQuestions.attemptId} = ${attempts.id}
          AND ${attemptQuestions.sectionPosition} = ${sections.position}
        JOIN ${revisions} ON ${revisions.id} = ${attemptQuestions.questionRevisionId}
        LEFT JOIN ${answers} ON ${answers.id} = ${attemptQuestions.selectedAnswerId}
        WHERE ${attempts.id} = ${attemptId}
        GROUP BY ${sections.position}, ${sections.name}, ${sections.questionCount}
        ORDER BY ${sections.position}
      `,
    }),
    findFinalAnswers: SqlSchema.findAll({
      Request: MockExamAttemptId,
      Result: finalAnswer.Result,
      execute: attemptId => sql`
        SELECT ${finalAnswer.columns}
        FROM ${attempts}
        JOIN ${attemptQuestions} ON ${attemptQuestions.attemptId} = ${attempts.id}
        JOIN ${revisions} ON ${revisions.id} = ${attemptQuestions.questionRevisionId}
          AND ${revisions.withdrawnAt} IS NULL
        JOIN ${answers} ON ${answers.id} = ${attemptQuestions.selectedAnswerId}
        WHERE ${attempts.id} = ${attemptId}
        ORDER BY ${attemptQuestions.position}
      `,
    }),
    findQuestions: SqlSchema.findAll({
      Request: Schema.Struct({
        ...PathAttempt.fields,
        positions: Schema.Array(AttemptQuestionPosition),
      }),
      Result: questionRecord.Result,
      execute: ({ userId, pathId, attemptId, positions }) => sql`
        SELECT ${questionRecord.columns}
        FROM ${attempts}
        JOIN ${attemptQuestions} ON ${attemptQuestions.attemptId} = ${attempts.id}
        JOIN ${revisions} ON ${revisions.id} = ${attemptQuestions.questionRevisionId}
        JOIN ${options} ON ${options.attemptId} = ${attemptQuestions.attemptId}
          AND ${options.position} = ${attemptQuestions.position}
        JOIN ${answers} ON ${answers.id} = ${options.questionAnswerId}
        WHERE ${attempts.id} = ${attemptId}
          AND ${attempts.userId} = ${userId}
          AND ${attempts.qualificationPathId} = ${pathId}
          AND ${attemptQuestions.position} IN ${sql.in(positions)}
        ORDER BY ${attemptQuestions.position}, ${options.optionPosition}
        LIMIT ${positions.length * writtenAnswerCount}
      `,
    }),
    findUnfinished: SqlSchema.findOneOption({
      Request: PathAttempts,
      Result: attemptSummary.Result,
      execute: ({ userId, pathId }) => sql`
        SELECT ${attemptSummary.columns}
        FROM ${attempts}
        WHERE ${attempts.userId} = ${userId}
          AND ${attempts.qualificationPathId} = ${pathId}
          AND ${attempts.status} IN ${sql.in(unfinishedAttemptStatuses)}
        LIMIT 1
      `,
    }),
    findLatest: SqlSchema.findOneOption({
      Request: PathAttempts,
      Result: latestAttempt.Result,
      execute: ({ userId, pathId }) => sql`
        SELECT ${latestAttempt.columns}
        FROM ${attempts}
        WHERE ${attempts.userId} = ${userId}
          AND ${attempts.qualificationPathId} = ${pathId}
        ORDER BY ${attempts.startedAt} DESC, ${attempts.id} DESC
        LIMIT 1
      `,
    }),
    findDetails: SqlSchema.findOneOption({
      Request: PathAttempt,
      Result: attemptDetails.Result,
      execute: ({ userId, pathId, attemptId }) => sql`
        SELECT ${attemptDetails.columns}
        FROM ${attempts}
        JOIN ${versions} ON ${versions.blueprintId} = ${attempts.blueprintId}
          AND ${versions.version} = ${attempts.blueprintVersion}
        CROSS JOIN LATERAL (
          SELECT COUNT(*)::integer AS question_count
          FROM ${attemptQuestions}
          WHERE ${attemptQuestions.attemptId} = ${attempts.id}
        ) question_totals
        WHERE ${attempts.id} = ${attemptId}
          AND ${attempts.userId} = ${userId}
          AND ${attempts.qualificationPathId} = ${pathId}
        LIMIT 1
      `,
    }),
    findSections: SqlSchema.findAll({
      Request: Schema.Struct({
        attemptId: MockExamAttemptId,
        blueprintId: ExamBlueprintId,
        version: ExamBlueprintVersion,
      }),
      Result: attemptSection.Result,
      execute: ({ attemptId, blueprintId, version }) => sql`
        SELECT ${attemptSection.columns}
        FROM ${sections}
        JOIN ${attemptQuestions} ON ${attemptQuestions.attemptId} = ${attemptId}
          AND ${attemptQuestions.sectionPosition} = ${sections.position}
        WHERE ${sections.blueprintId} = ${blueprintId}
          AND ${sections.version} = ${version}
        GROUP BY ${sections.position}, ${sections.name}
        ORDER BY ${sections.position}
      `,
    }),
    findQuestionStates: SqlSchema.findAll({
      Request: MockExamAttemptId,
      Result: questionState.Result,
      execute: attemptId => sql`
        SELECT ${questionState.columns}
        FROM ${attemptQuestions}
        WHERE ${attemptQuestions.attemptId} = ${attemptId}
        ORDER BY ${attemptQuestions.position}
      `,
    }),
    findStoredSections: SqlSchema.findAll({
      Request: Schema.Array(MockExamAttemptId),
      Result: storedSection.Result,
      execute: attemptIds => sql`
        SELECT ${storedSection.columns}
        FROM ${sectionResults}
        JOIN ${attempts} ON ${attempts.id} = ${sectionResults.attemptId}
        JOIN ${sections} ON ${sections.blueprintId} = ${attempts.blueprintId}
          AND ${sections.version} = ${attempts.blueprintVersion}
          AND ${sections.position} = ${sectionResults.position}
        WHERE ${sectionResults.attemptId} IN ${sql.in(attemptIds)}
        ORDER BY ${sectionResults.attemptId}, ${sections.position}
      `,
    }),
    findPauses: SqlSchema.findAll({
      Request: MockExamAttemptId,
      Result: attemptPause.Result,
      execute: attemptId => sql`
        SELECT ${attemptPause.columns}
        FROM ${mockExamAttemptPauses}
        WHERE ${mockExamAttemptPauses.attemptId} = ${attemptId}
        ORDER BY ${mockExamAttemptPauses.pausedAt}, ${mockExamAttemptPauses.id}
      `,
    }),
    findStatus: SqlSchema.findOneOption({
      Request: PathAttempt,
      Result: attemptStatus.Result,
      execute: ({ userId, pathId, attemptId }) => sql`
        SELECT ${attemptStatus.columns}
        FROM ${mockExamAttempts}
        WHERE ${mockExamAttempts.id} = ${attemptId}
          AND ${mockExamAttempts.userId} = ${userId}
          AND ${mockExamAttempts.qualificationPathId} = ${pathId}
        LIMIT 1
      `,
    }),
    lockClock: SqlSchema.findOneOption({
      Request: PathAttempt,
      Result: attemptClock.Result,
      execute: ({ userId, pathId, attemptId }) => sql`
        SELECT ${attemptClock.columns}
        FROM ${attempts}
        JOIN ${versions} ON ${versions.blueprintId} = ${attempts.blueprintId}
          AND ${versions.version} = ${attempts.blueprintVersion}
        WHERE ${attempts.id} = ${attemptId}
          AND ${attempts.userId} = ${userId}
          AND ${attempts.qualificationPathId} = ${pathId}
        LIMIT 1
        FOR UPDATE OF a
      `,
    }),
    add: SqlSchema.findOne({
      Request: mockExamAttempts.insertSchema(
        'userId',
        'qualificationPathId',
        'blueprintId',
        'blueprintVersion',
        'userExamGoalVersion',
        'retryOf',
        'status',
        'startedAt',
      ),
      Result: latestAttempt.Result,
      execute: values => sql`
        INSERT INTO ${mockExamAttempts} ${sql.insert(values)}
        RETURNING ${mockExamAttempts.id}
      `,
    }),
    addQuestions: SqlSchema.void({
      Request: Schema.NonEmptyArray(
        mockExamAttemptQuestions.insertSchema(
          'attemptId',
          'position',
          'sectionPosition',
          'questionId',
          'questionRevisionId',
          'version',
        ),
      ),
      execute: rows => sql`INSERT INTO ${mockExamAttemptQuestions} ${sql.insert(rows)}`,
    }),
    addAnswerOptions: SqlSchema.void({
      Request: Schema.NonEmptyArray(
        mockExamAttemptAnswerOptions.insertSchema(
          'attemptId',
          'position',
          'questionRevisionId',
          'optionPosition',
          'questionAnswerId',
        ),
      ),
      execute: rows => sql`INSERT INTO ${mockExamAttemptAnswerOptions} ${sql.insert(rows)}`,
    }),
    addSectionResult: SqlSchema.void({
      Request: mockExamAttemptSectionResults.insertSchema(
        'attemptId',
        'position',
        'questionCount',
        'correctCount',
      ),
      execute: values => sql`INSERT INTO ${mockExamAttemptSectionResults} ${sql.insert(values)}`,
    }),
    scoreWithdrawnQuestions: SqlSchema.void({
      Request: MockExamAttemptId,
      execute: attemptId => sql`
        UPDATE ${attemptQuestions}
        SET ${Table.names(attemptQuestions.scoredWithdrawn)} = ${revisions.withdrawnAt} IS NOT NULL
        FROM ${revisions}
        WHERE ${attemptQuestions.attemptId} = ${attemptId}
          AND ${revisions.id} = ${attemptQuestions.questionRevisionId}
      `,
    }),
    endOpenPause: SqlSchema.void({
      Request: Schema.Struct({ attemptId: MockExamAttemptId, endedAt: DateTimeUtc }),
      execute: ({ attemptId, endedAt }) => sql`
        UPDATE ${mockExamAttemptPauses}
        SET ${Table.names(mockExamAttemptPauses.endedAt)} = ${endedAt}
        WHERE ${mockExamAttemptPauses.attemptId} = ${attemptId}
          AND ${mockExamAttemptPauses.endedAt} IS NULL
      `,
    }),
    addPause: SqlSchema.void({
      Request: mockExamAttemptPauses.insertSchema('attemptId', 'pausedAt'),
      execute: values => sql`INSERT INTO ${mockExamAttemptPauses} ${sql.insert(values)}`,
    }),
    abandon: SqlSchema.void({
      Request: Schema.Struct({
        id: MockExamAttemptId,
        ...mockExamAttempts.updateSchema('status', 'finishedAt', 'pauseCount', 'pauseSeconds')
          .fields,
      }),
      execute: ({ id, ...changes }) => sql`
        UPDATE ${mockExamAttempts}
        SET ${sql.update(changes)}
        WHERE ${mockExamAttempts.id} = ${id}
      `,
    }),
    finish: SqlSchema.void({
      Request: Schema.Struct({
        id: MockExamAttemptId,
        ...mockExamAttempts.updateSchema(
          'status',
          'earnedXp',
          'endReason',
          'finishedAt',
          'correctCount',
          'incorrectCount',
          'unansweredCount',
          'percent',
          'passed',
          'activeSeconds',
          'pauseCount',
          'pauseSeconds',
        ).fields,
      }),
      execute: ({ id, earnedXp, endReason, ...changes }) => sql`
        UPDATE ${mockExamAttempts}
        SET ${Table.names(mockExamAttempts.earnedXp)} = ${earnedXp},
          ${Table.names(mockExamAttempts.endReason)} = ${endReason},
          ${sql.update(changes)}
        WHERE ${mockExamAttempts.id} = ${id}
      `,
    }),
    changeStatus: SqlSchema.void({
      Request: Schema.Struct({
        id: MockExamAttemptId,
        ...mockExamAttempts.updateSchema('status').fields,
      }),
      execute: ({ id, ...changes }) => sql`
        UPDATE ${mockExamAttempts}
        SET ${sql.update(changes)}
        WHERE ${mockExamAttempts.id} = ${id}
      `,
    }),
    saveAnswer: SqlSchema.void({
      Request: Schema.Struct({
        attemptId: MockExamAttemptId,
        position: AttemptQuestionPosition,
        ...mockExamAttemptQuestions.updateSchema('selectedAnswerId', 'version').fields,
      }),
      execute: ({ attemptId, position, ...changes }) => sql`
        UPDATE ${mockExamAttemptQuestions}
        SET ${sql.update(changes)}
        WHERE ${mockExamAttemptQuestions.attemptId} = ${attemptId}
          AND ${mockExamAttemptQuestions.position} = ${position}
      `,
    }),
    flagQuestion: SqlSchema.void({
      Request: Schema.Struct({
        attemptId: MockExamAttemptId,
        position: AttemptQuestionPosition,
        ...mockExamAttemptQuestions.updateSchema('isFlagged', 'version').fields,
      }),
      execute: ({ attemptId, position, ...changes }) => sql`
        UPDATE ${mockExamAttemptQuestions}
        SET ${sql.update(changes)}
        WHERE ${mockExamAttemptQuestions.attemptId} = ${attemptId}
          AND ${mockExamAttemptQuestions.position} = ${position}
      `,
    }),
    deletePathAttempts: SqlSchema.void({
      Request: PathAttempts,
      execute: ({ userId, pathId }) => sql`
        DELETE FROM ${mockExamAttempts}
        WHERE ${mockExamAttempts.userId} = ${userId}
          AND ${mockExamAttempts.qualificationPathId} = ${pathId}
      `,
    }),
  }
}
