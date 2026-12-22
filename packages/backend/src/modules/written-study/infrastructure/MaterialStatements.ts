import { UserId } from '@inzpro/domain/modules/identity/user'
import { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import {
  PathDocumentPosition,
  QuestionCount,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import {
  SessionQuestionSelection,
  uncoveredQuestions,
} from '@inzpro/domain/modules/learning/study-session'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Option, Schema } from 'effect'
import { type SqlClient, SqlSchema, type Statement } from 'effect/sql'
import { cursorQuery } from '~backend/database/CursorPagination.js'
import * as Table from '~backend/database/Table.js'
import {
  pathQuestions,
  questionAnswers,
  questionRevisions,
  writtenQuestions,
} from '~backend/database/tables/learning-content.js'
import { pathDocuments, referenceDocuments } from '~backend/database/tables/sources.js'
import {
  writtenFavoriteQuestions,
  writtenLearningRounds,
  writtenQuestionCoverage,
  writtenQuestionNotes,
} from '~backend/database/tables/written-study.js'
import {
  LearningRoundNumber,
  LearningRoundProgress,
} from '~backend/modules/learning/domain/LearningRoundModel.js'
import {
  DocumentQuestion,
  DocumentQuestionPool,
  SessionDocument,
} from '~backend/modules/written-study/domain/StudyDocumentModel.js'

const placements = pathDocuments.as('pd')

const documents = referenceDocuments.as('d')

const paths = pathQuestions.as('pq')

const questions = writtenQuestions.as('q')

const publications = questionRevisions.as('publication')

const revisions = questionRevisions.as('r')

const coverage = writtenQuestionCoverage.as('c')

const coveredRevisions = questionRevisions.as('cr')

const answers = questionAnswers.as('a')

const favorites = writtenFavoriteQuestions.as('f')

const notes = writtenQuestionNotes.as('n')

export const CandidateRow = Schema.Struct({
  questionId: WrittenQuestionId,
  questionRevisionId: QuestionRevisionId,
  answerId: QuestionAnswerId,
})

const documentPool = Table.select({
  ...documents.pick('id', 'abbreviation', 'title'),
  availableQuestionCount: Table.expression(QuestionCount)`COUNT(${revisions.id})::integer`,
  completedQuestionCount: Table.expression(QuestionCount)`COUNT(${coveredRevisions.id})::integer`,
})

const documentPlacement = Table.select(placements.pick('position'))

export const PagedDocumentPool = Schema.Struct({
  ...documentPool.Result.fields,
  ...documentPlacement.Result.fields,
})

const listedQuestion = Table.select({ questionId: questions.id, ...revisions.pick('body') })

const pathDocument = Table.select(documents.pick('id', 'abbreviation', 'title'))

const candidateQuestion = Table.select({
  questionId: questions.id,
  questionRevisionId: revisions.id,
  ...questions.pick('createdAt'),
})

const PathLearner = Schema.Struct({ userId: UserId, pathId: QualificationPathId })

const RoundPools = Schema.Struct({ ...PathLearner.fields, round: LearningRoundNumber })

export const makeMaterialStatements = (sql: SqlClient.SqlClient) => {
  const roundCoverage = (userId: string, round: number | Statement.Fragment) => sql`
    LEFT JOIN ${coverage} ON ${coverage.userId} = ${userId}
      AND ${coverage.qualificationPathId} = ${paths.qualificationPathId}
      AND ${coverage.questionId} = ${questions.id}
      AND ${coverage.roundNumber} = ${round}
    LEFT JOIN ${coveredRevisions} ON ${coveredRevisions.id} = ${coverage.questionRevisionId}
      AND ${coveredRevisions.substantiveRevisionId} = ${revisions.substantiveRevisionId}
  `

  const documentPools = ({ userId, pathId, round }: typeof RoundPools.Encoded) => sql`
    FROM ${placements}
    JOIN ${documents} ON ${documents.id} = ${placements.documentId}
    LEFT JOIN ${paths} ON ${paths.qualificationPathId} = ${placements.qualificationPathId}
      AND ${paths.documentId} = ${documents.id}
    LEFT JOIN ${questions} ON ${questions.id} = ${paths.questionId}
    LEFT JOIN ${publications} ON ${publications.id} = ${questions.currentRevisionId}
      AND ${publications.publishedAt} IS NOT NULL
    LEFT JOIN ${revisions} ON ${revisions.id} = ${publications.id}
      AND ${revisions.withdrawnAt} IS NULL
    ${roundCoverage(userId, round)}
    WHERE ${placements.qualificationPathId} = ${pathId}
  `

  return {
    paginateDocuments: cursorQuery(sql, {
      Request: RoundPools,
      Result: PagedDocumentPool,
      key: Schema.Struct({ position: PathDocumentPosition }),
      order: [['position', placements.position, 'asc']],
      rows: (pools, window) => sql`
        SELECT ${documentPool.columns}, ${documentPlacement.columns}
        ${documentPools(pools)}
          AND ${window.after}
        GROUP BY ${documents.id}, ${documents.abbreviation}, ${documents.title}, ${placements.position}
        HAVING COUNT(${publications.id}) > 0
        ORDER BY ${window.orderBy}
        LIMIT ${window.limit}
      `,
    }),
    paginateDocumentQuestions: cursorQuery(sql, {
      Request: Schema.Struct({ ...PathLearner.fields, documentId: ReferenceDocumentId }),
      Result: DocumentQuestion,
      key: Schema.Struct({ questionId: WrittenQuestionId }),
      order: [['questionId', questions.id, 'asc']],
      rows: ({ userId, pathId, documentId }, window) => sql`
        SELECT ${listedQuestion.columns},
          EXISTS (
            SELECT 1
            FROM ${favorites}
            WHERE ${favorites.userId} = ${userId}
              AND ${favorites.questionId} = ${questions.id}
          ) AS is_favorite,
          EXISTS (
            SELECT 1
            FROM ${notes}
            WHERE ${notes.userId} = ${userId}
              AND ${notes.questionId} = ${questions.id}
          ) AS has_note
        FROM ${paths}
        JOIN ${questions} ON ${questions.id} = ${paths.questionId}
        JOIN ${revisions} ON ${revisions.id} = ${questions.currentRevisionId}
          AND ${revisions.publishedAt} IS NOT NULL
          AND ${revisions.withdrawnAt} IS NULL
        WHERE ${sql.and([
          sql`${paths.qualificationPathId} = ${pathId}`,
          sql`${paths.documentId} = ${documentId}`,
          window.after,
        ])}
        ORDER BY ${window.orderBy}
        LIMIT ${window.limit}
      `,
    }),
    findLearningRound: SqlSchema.findOne({
      Request: PathLearner,
      Result: LearningRoundProgress,
      execute: ({ userId, pathId }) => sql`
        WITH lr AS (
          SELECT COALESCE(
            (
              SELECT ${writtenLearningRounds.roundNumber}
              FROM ${writtenLearningRounds}
              WHERE ${writtenLearningRounds.userId} = ${userId}
                AND ${writtenLearningRounds.qualificationPathId} = ${pathId}
              LIMIT 1
            ),
            1
          ) AS round
        )
        SELECT lr.round, COUNT(${revisions.id})::integer AS question_count, COUNT(${coveredRevisions.id})::integer AS covered_question_count
        FROM lr
        LEFT JOIN ${paths} ON ${paths.qualificationPathId} = ${pathId}
        LEFT JOIN ${questions} ON ${questions.id} = ${paths.questionId}
        LEFT JOIN ${revisions} ON ${revisions.id} = ${questions.currentRevisionId}
          AND ${revisions.publishedAt} IS NOT NULL
          AND ${revisions.withdrawnAt} IS NULL
        ${roundCoverage(userId, sql`lr.round`)}
        GROUP BY lr.round
      `,
    }),
    findNextDocument: SqlSchema.findOneOption({
      Request: Schema.Struct({
        ...RoundPools.fields,
        fromDocumentId: Schema.Option(ReferenceDocumentId),
        skipsStartDocument: Schema.Boolean,
      }),
      Result: DocumentQuestionPool,
      execute: ({ fromDocumentId, skipsStartDocument, ...pools }) => {
        const isCovered = sql`COUNT(${revisions.id}) <= COUNT(${coveredRevisions.id})`

        const order = sql.csv([
          isCovered,
          ...Option.match(fromDocumentId, {
            onNone: () => [],
            onSome: id => {
              const start = sql`(
                SELECT ${pathDocuments.position}
                FROM ${pathDocuments}
                WHERE ${pathDocuments.qualificationPathId} = ${pools.pathId}
                  AND ${pathDocuments.documentId} = ${id}
              )`

              return [
                skipsStartDocument
                  ? sql`${placements.position} <= ${start}`
                  : sql`CASE WHEN ${isCovered} THEN ${placements.position} <= ${start} ELSE ${placements.position} < ${start} END`,
              ]
            },
          }),
          sql`${placements.position}`,
        ])

        return sql`
          SELECT ${documentPool.columns}
          ${documentPools(pools)}
          GROUP BY ${documents.id}, ${documents.abbreviation}, ${documents.title}, ${placements.position}
          HAVING COUNT(${revisions.id}) > 0
          ORDER BY ${order}
          LIMIT 1
        `
      },
    }),
    findDocument: SqlSchema.findOneOption({
      Request: Schema.Struct({ ...RoundPools.fields, documentId: ReferenceDocumentId }),
      Result: DocumentQuestionPool,
      execute: ({ documentId, ...pools }) => sql`
        SELECT ${documentPool.columns}
        ${documentPools(pools)}
          AND ${documents.id} = ${documentId}
        GROUP BY ${documents.id}, ${documents.abbreviation}, ${documents.title}
        LIMIT 1
      `,
    }),
    findPathDocument: SqlSchema.findOneOption({
      Request: Schema.Struct({ pathId: QualificationPathId, documentId: ReferenceDocumentId }),
      Result: SessionDocument,
      execute: ({ pathId, documentId }) => sql`
        SELECT ${pathDocument.columns}
        FROM ${placements}
        JOIN ${documents} ON ${documents.id} = ${placements.documentId}
        WHERE ${placements.qualificationPathId} = ${pathId}
          AND ${placements.documentId} = ${documentId}
        LIMIT 1
      `,
    }),
    findPathPresence: SqlSchema.findOne({
      Request: Schema.Struct({ pathId: QualificationPathId, questionId: WrittenQuestionId }),
      Result: Schema.Struct({ isOnPath: Schema.Boolean }),
      execute: ({ pathId, questionId }) => sql`
        SELECT EXISTS (
          SELECT 1
          FROM ${paths}
          JOIN ${questions} ON ${questions.id} = ${paths.questionId}
          JOIN ${revisions} ON ${revisions.id} = ${questions.currentRevisionId}
            AND ${revisions.publishedAt} IS NOT NULL
          WHERE ${paths.qualificationPathId} = ${pathId}
            AND ${paths.questionId} = ${questionId}
        ) AS is_on_path
      `,
    }),
    findSessionCandidates: SqlSchema.findAll({
      Request: Schema.Struct({
        ...RoundPools.fields,
        documentId: ReferenceDocumentId,
        selection: SessionQuestionSelection,
        limit: QuestionCount,
      }),
      Result: CandidateRow,
      execute: ({ userId, pathId, round, documentId, selection, limit }) => {
        const uncovered =
          selection === uncoveredQuestions
            ? sql`NOT EXISTS (
                SELECT 1
                FROM ${coverage}
                JOIN ${coveredRevisions} ON ${coveredRevisions.id} = ${coverage.questionRevisionId}
                WHERE ${coverage.userId} = ${userId}
                  AND ${coverage.qualificationPathId} = ${paths.qualificationPathId}
                  AND ${coverage.questionId} = ${questions.id}
                  AND ${coverage.roundNumber} = ${round}
                  AND ${coveredRevisions.substantiveRevisionId} = ${revisions.substantiveRevisionId}
              )`
            : sql`true`

        return sql`
          SELECT candidate.question_id, candidate.question_revision_id, ${answers.id} AS answer_id
          FROM (
            SELECT ${candidateQuestion.columns}
            FROM ${paths}
            JOIN ${questions} ON ${questions.id} = ${paths.questionId}
            JOIN ${revisions} ON ${revisions.id} = ${questions.currentRevisionId}
              AND ${revisions.publishedAt} IS NOT NULL
              AND ${revisions.withdrawnAt} IS NULL
            WHERE ${paths.qualificationPathId} = ${pathId}
              AND ${paths.documentId} = ${documentId}
              AND ${uncovered}
            ORDER BY ${questions.createdAt}, ${questions.id}
            LIMIT ${limit}
          ) candidate
          JOIN ${answers} ON ${answers.questionRevisionId} = candidate.question_revision_id
          ORDER BY candidate.created_at, candidate.question_id, ${answers.createdAt}, ${answers.id}
        `
      },
    }),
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
  }
}
