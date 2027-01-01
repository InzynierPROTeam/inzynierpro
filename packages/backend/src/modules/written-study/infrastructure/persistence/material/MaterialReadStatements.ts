import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  PathDocumentPosition,
  QuestionCount,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import {
  SessionQuestionSelection,
  uncoveredQuestions,
} from '@inzpro/domain/modules/learning/study-session'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Option, Schema } from 'effect'
import { type SqlClient, SqlSchema, type Statement } from 'effect/sql'
import {
  availableWrittenQuestions,
  pathQuestions,
  questionAnswers,
  questionRevisions,
  writtenQuestions,
} from '~backend/database/tables/learning-content.js'
import { referenceDocuments, pathScopeDocuments } from '~backend/database/tables/sources.js'
import {
  writtenFavoriteQuestions,
  writtenLearningRounds,
  writtenQuestionCoverage,
  writtenQuestionNotes,
} from '~backend/database/tables/written-study.js'
import { LearningRoundNumber, LearningRoundProgress } from '~backend/modules/learning/public.js'
import { cursorQuery } from '~backend/runtime/database/CursorPagination.js'
import * as Table from '~backend/runtime/database/Table.js'

import {
  DocumentQuestion,
  DocumentQuestionPool,
  SessionDocument,
} from '../../../domain/StudyMaterial.js'
import { CandidateRow } from '../CandidateStatements.js'

const scopeDocuments = pathScopeDocuments.as('scope')

const placements = scopeDocuments

const documents = referenceDocuments.as('d')

const paths = pathQuestions.as('pq')

const questions = writtenQuestions.as('q')

const publications = questionRevisions.as('publication')

const revisions = questionRevisions.as('r')

const available = availableWrittenQuestions.as('aq')

const coverage = writtenQuestionCoverage.as('c')

const coveredRevisions = questionRevisions.as('cr')

const answers = questionAnswers.as('a')

const favorites = writtenFavoriteQuestions.as('f')

const notes = writtenQuestionNotes.as('n')

const documentPool = Table.select({
  ...documents.pick('id', 'abbreviation', 'title'),
  availableQuestionCount: Table.expression(QuestionCount)`COUNT(${available.revisionId})::integer`,
  completedQuestionCount: Table.expression(QuestionCount)`COUNT(${coveredRevisions.id})::integer`,
})

const documentPlacement = Table.select(placements.pick('position'))

export const PagedDocumentPool = Schema.Struct({
  ...documentPool.Result.fields,
  ...documentPlacement.Result.fields,
})

const listedQuestion = Table.select({
  questionId: available.questionId,
  ...revisions.pick('body'),
})

const pathDocument = Table.select(documents.pick('id', 'abbreviation', 'title'))

const candidateQuestion = Table.select({
  questionId: available.questionId,
  questionRevisionId: available.revisionId,
})

const PathLearner = Schema.Struct({ userId: UserId, pathId: QualificationPathId })

const RoundPools = Schema.Struct({ ...PathLearner.fields, round: LearningRoundNumber })

export const makeMaterialReadStatements = (sql: SqlClient.SqlClient) => {
  const roundCoverage = (userId: string, round: number | Statement.Fragment) => sql`
    LEFT JOIN ${coverage} ON ${coverage.userId} = ${userId}
      AND ${coverage.qualificationPathId} = ${available.qualificationPathId}
      AND ${coverage.questionId} = ${available.questionId}
      AND ${coverage.roundNumber} = ${round}
    LEFT JOIN ${coveredRevisions} ON ${coveredRevisions.id} = ${coverage.questionRevisionId}
      AND ${coveredRevisions.substantiveRevisionId} = ${available.substantiveRevisionId}
  `

  const documentPools = ({ userId, pathId, round }: typeof RoundPools.Encoded) => sql`
    FROM learner_scope_documents(${userId}, ${pathId}) AS scope
    JOIN ${documents} ON ${documents.id} = ${placements.documentId}
    LEFT JOIN ${paths} ON ${paths.qualificationPathId} = ${placements.qualificationPathId}
      AND ${paths.documentId} = ${documents.id}
    LEFT JOIN ${questions} ON ${questions.id} = ${paths.questionId}
    LEFT JOIN ${publications} ON ${publications.id} = ${questions.currentRevisionId}
      AND ${publications.publishedAt} IS NOT NULL
    LEFT JOIN ${available} ON ${available.qualificationPathId} = ${paths.qualificationPathId}
      AND ${available.questionId} = ${paths.questionId}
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
      order: [['questionId', available.questionId, 'asc']],
      rows: ({ userId, pathId, documentId }, window) => sql`
        SELECT ${listedQuestion.columns},
          EXISTS (
            SELECT 1
            FROM ${favorites}
            WHERE ${favorites.userId} = ${userId}
              AND ${favorites.questionId} = ${available.questionId}
          ) AS is_favorite,
          EXISTS (
            SELECT 1
            FROM ${notes}
            WHERE ${notes.userId} = ${userId}
              AND ${notes.questionId} = ${available.questionId}
          ) AS has_note
        FROM ${available}
        JOIN ${revisions} ON ${revisions.id} = ${available.revisionId}
        WHERE ${sql.and([
          sql`${available.qualificationPathId} = ${pathId}`,
          sql`${available.documentId} = ${documentId}`,
          sql`${available.documentId} IN (SELECT document_id FROM learner_scope_documents(${userId}, ${pathId}))`,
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
        SELECT lr.round, COUNT(${available.revisionId})::integer AS question_count, COUNT(${coveredRevisions.id})::integer AS covered_question_count
        FROM lr
        LEFT JOIN ${available} ON ${available.qualificationPathId} = ${pathId}
          AND ${available.documentId} IN (SELECT document_id FROM learner_scope_documents(${userId}, ${pathId}))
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
        const isCovered = sql`COUNT(${available.revisionId}) <= COUNT(${coveredRevisions.id})`

        const order = sql.csv([
          isCovered,
          ...Option.match(fromDocumentId, {
            onNone: () => [],
            onSome: id => {
              const start = sql`(
                SELECT ${placements.position}
                FROM learner_scope_documents(${pools.userId}, ${pools.pathId}) AS scope
                WHERE ${placements.documentId} = ${id}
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
          HAVING COUNT(${available.revisionId}) > 0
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
      Request: Schema.Struct({ ...PathLearner.fields, documentId: ReferenceDocumentId }),
      Result: SessionDocument,
      execute: ({ userId, pathId, documentId }) => sql`
        SELECT ${pathDocument.columns}
        FROM learner_scope_documents(${userId}, ${pathId}) AS scope
        JOIN ${documents} ON ${documents.id} = ${placements.documentId}
        WHERE ${placements.documentId} = ${documentId}
        LIMIT 1
      `,
    }),
    findPathPresence: SqlSchema.findOne({
      Request: Schema.Struct({ ...PathLearner.fields, questionId: WrittenQuestionId }),
      Result: Schema.Struct({ isOnPath: Schema.Boolean }),
      execute: ({ userId, pathId, questionId }) => sql`
        SELECT EXISTS (
          SELECT 1
          FROM ${paths}
          JOIN ${questions} ON ${questions.id} = ${paths.questionId}
          JOIN ${revisions} ON ${revisions.id} = ${questions.currentRevisionId}
            AND ${revisions.publishedAt} IS NOT NULL
          WHERE ${paths.qualificationPathId} = ${pathId}
            AND ${paths.questionId} = ${questionId}
            AND ${paths.documentId} IN (SELECT document_id FROM learner_scope_documents(${userId}, ${pathId}))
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
                  AND ${coverage.qualificationPathId} = ${available.qualificationPathId}
                  AND ${coverage.questionId} = ${available.questionId}
                  AND ${coverage.roundNumber} = ${round}
                  AND ${coveredRevisions.substantiveRevisionId} = ${available.substantiveRevisionId}
              )`
            : sql`true`

        return sql`
          SELECT candidate.question_id, candidate.question_revision_id, ${answers.id} AS answer_id
          FROM (
            SELECT ${candidateQuestion.columns},
              ROW_NUMBER() OVER (
                ORDER BY study_importance(${revisions.classification}, ${available.qualificationPathId}) DESC,
                  study_report_count(${available.questionId}) DESC, RANDOM()
              ) AS draw_position
            FROM ${available}
            JOIN ${revisions} ON ${revisions.id} = ${available.revisionId}
            WHERE ${available.qualificationPathId} = ${pathId}
              AND ${available.documentId} = ${documentId}
              AND ${available.documentId} IN (SELECT document_id FROM learner_scope_documents(${userId}, ${pathId}))
              AND ${uncovered}
            ORDER BY draw_position
            LIMIT ${limit}
          ) candidate
          JOIN ${answers} ON ${answers.questionRevisionId} = candidate.question_revision_id
          ORDER BY candidate.draw_position, ${answers.createdAt}, ${answers.id}
        `
      },
    }),
  }
}
