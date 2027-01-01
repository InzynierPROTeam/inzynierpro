import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  QuestionOrigin,
  WithdrawalReason,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { RecordedChangeKind } from '@inzpro/domain/modules/learning-content/question-revision'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { AnyRichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  pathQuestions,
  questionAnswers,
  questionReferences,
  questionRevisions,
  writtenQuestionPathChanges,
  writtenQuestions,
} from '~backend/database/tables/learning-content.js'
import { pathDocuments } from '~backend/database/tables/sources.js'
import * as Table from '~backend/runtime/database/Table.js'

const questions = writtenQuestions.as('q')

const current = questionRevisions.as('current')

const draft = questionRevisions.as('draft')

const editableQuestion = Table.select({
  ...questions.pick('documentId', 'currentRevisionId'),
  published: Table.expression(Schema.Boolean)`${current.publishedAt} IS NOT NULL`,
  withdrawn: Table.expression(Schema.Boolean)`${current.withdrawnAt} IS NOT NULL`,
  substantiveRevisionId: current.substantiveRevisionId,
  draftRevisionId: Table.nullable(draft.id),
  draftVersion: Table.nullable(draft.draftVersion),
  draftVerified: Table.expression(Schema.Boolean)`${draft.verifiedAt} IS NOT NULL`,
})

const EditableQuestionRecord = Schema.Struct({
  ...editableQuestion.Result.fields,
  currentRevisionId: QuestionRevisionId,
  substantiveRevisionId: QuestionRevisionId,
})

const publication = Table.select({
  published: Table.expression(Schema.Boolean)`${questionRevisions.publishedAt} IS NOT NULL`,
  withdrawn: Table.expression(Schema.Boolean)`${questionRevisions.withdrawnAt} IS NOT NULL`,
})

const PublishableRecord = Schema.Struct({ explanation: AnyRichContent })

const documentPath = Table.select({ pathId: pathDocuments.qualificationPathId })

const assignedPath = Table.select({ pathId: pathQuestions.qualificationPathId })

const assignedQuestion = Table.select(pathQuestions.pick('questionId'))

const createdQuestion = Table.select(writtenQuestions.pick('id'))

const createdDraft = Table.select({
  revisionId: questionRevisions.id,
  version: questionRevisions.draftVersion,
})

const savedDraft = Table.select({ version: questionRevisions.draftVersion })

export const makeWrittenQuestionStatements = (sql: SqlClient.SqlClient) => ({
  lockQuestion: SqlSchema.void({
    Request: WrittenQuestionId,
    execute: questionId => sql`
      SELECT ${writtenQuestions.id}
      FROM ${writtenQuestions}
      WHERE ${writtenQuestions.id} = ${questionId}
      FOR NO KEY UPDATE
    `,
  }),
  findEditableQuestion: SqlSchema.findOneOption({
    Request: WrittenQuestionId,
    Result: EditableQuestionRecord,
    execute: questionId => sql`
      SELECT ${editableQuestion.columns}
      FROM ${questions}
      JOIN ${current} ON ${current.id} = ${questions.currentRevisionId}
      LEFT JOIN ${draft} ON ${draft.questionId} = ${questions.id}
        AND ${draft.publishedAt} IS NULL
      WHERE ${questions.id} = ${questionId}
      LIMIT 1
    `,
  }),
  findPublishableContent: SqlSchema.findOneOption({
    Request: QuestionRevisionId,
    Result: PublishableRecord,
    execute: revisionId => sql`
      SELECT ${questionRevisions.explanation}
      FROM ${questionRevisions}
      WHERE ${questionRevisions.id} = ${revisionId}
        AND ${questionRevisions.publishedAt} IS NULL
        AND NOT EXISTS (
          SELECT 1
          FROM jsonb_array_elements(${questionRevisions.classification}->'importance') AS entry
          WHERE NOT EXISTS (
            SELECT 1
            FROM ${pathQuestions}
            WHERE ${pathQuestions.questionId} = ${questionRevisions.questionId}
              AND ${pathQuestions.qualificationPathId} = (entry->>'pathId')::uuid
          )
        )
      LIMIT 1
    `,
  }),
  findRevisionPublication: SqlSchema.findOneOption({
    Request: Schema.Struct({ questionId: WrittenQuestionId, revisionId: QuestionRevisionId }),
    Result: publication.Result,
    execute: ({ questionId, revisionId }) => sql`
      SELECT ${publication.columns}
      FROM ${questionRevisions}
      WHERE ${questionRevisions.id} = ${revisionId}
        AND ${questionRevisions.questionId} = ${questionId}
      LIMIT 1
    `,
  }),
  findDocumentPaths: SqlSchema.findAll({
    Request: ReferenceDocumentId,
    Result: documentPath.Result,
    execute: documentId => sql`
      SELECT ${documentPath.columns}
      FROM ${pathDocuments}
      WHERE ${pathDocuments.documentId} = ${documentId}
    `,
  }),
  findAssignedPaths: SqlSchema.findAll({
    Request: WrittenQuestionId,
    Result: assignedPath.Result,
    execute: questionId => sql`
      SELECT ${assignedPath.columns}
      FROM ${pathQuestions}
      WHERE ${pathQuestions.questionId} = ${questionId}
    `,
  }),
  addQuestion: SqlSchema.findOne({
    Request: writtenQuestions.insertSchema('documentId'),
    Result: createdQuestion.Result,
    execute: values => sql`
      INSERT INTO ${writtenQuestions} ${sql.insert(values)}
      RETURNING ${createdQuestion.columns}
    `,
  }),
  addDraft: SqlSchema.findOne({
    Request: questionRevisions.insertSchema(
      'questionId',
      'body',
      'explanation',
      'classification',
      'authorId',
      'origin',
      'changeKind',
    ),
    Result: createdDraft.Result,
    execute: ({
      questionId,
      body,
      explanation,
      classification,
      authorId,
      origin,
      changeKind,
    }) => sql`
      WITH revision AS (
        SELECT uuidv7() AS id
      )
      INSERT INTO ${questionRevisions} (${Table.names(
        questionRevisions.id,
        questionRevisions.questionId,
        questionRevisions.body,
        questionRevisions.explanation,
        questionRevisions.classification,
        questionRevisions.changeKind,
        questionRevisions.substantiveRevisionId,
        questionRevisions.authorId,
        questionRevisions.origin,
      )})
      SELECT revision.id, ${questionId}, ${body}, ${explanation}::jsonb, ${classification}::jsonb, ${changeKind}, revision.id, ${authorId}, ${origin}
      FROM revision
      RETURNING ${createdDraft.columns}
    `,
  }),
  addAnswer: SqlSchema.void({
    Request: questionAnswers.insertSchema('questionRevisionId', 'text', 'isCorrect'),
    execute: values => sql`INSERT INTO ${questionAnswers} ${sql.insert(values)}`,
  }),
  makeCurrentRevision: SqlSchema.void({
    Request: writtenQuestions.updateSchema('id', 'currentRevisionId'),
    execute: ({ id, ...changes }) => sql`
      UPDATE ${writtenQuestions}
      SET ${sql.update(changes)}
      WHERE ${writtenQuestions.id} = ${id}
    `,
  }),
  copyRevisionToDraft: SqlSchema.findOne({
    Request: Schema.Struct({
      sourceRevisionId: QuestionRevisionId,
      authorId: UserId,
      origin: QuestionOrigin,
    }),
    Result: createdDraft.Result,
    execute: ({ sourceRevisionId, authorId, origin }) => sql`
      INSERT INTO ${questionRevisions} (${Table.names(
        questionRevisions.questionId,
        questionRevisions.body,
        questionRevisions.explanation,
        questionRevisions.classification,
        questionRevisions.authorId,
        questionRevisions.origin,
      )})
      SELECT ${questionRevisions.questionId}, ${questionRevisions.body}, ${questionRevisions.explanation}, ${questionRevisions.classification}, ${authorId}, ${origin}
      FROM ${questionRevisions}
      WHERE ${questionRevisions.id} = ${sourceRevisionId}
      RETURNING ${createdDraft.columns}
    `,
  }),
  copyAnswers: SqlSchema.void({
    Request: Schema.Struct({
      revisionId: QuestionRevisionId,
      sourceRevisionId: QuestionRevisionId,
    }),
    execute: ({ revisionId, sourceRevisionId }) => sql`
      INSERT INTO ${questionAnswers} (${Table.names(
        questionAnswers.questionRevisionId,
        questionAnswers.text,
        questionAnswers.isCorrect,
      )})
      SELECT ${revisionId}, ${questionAnswers.text}, ${questionAnswers.isCorrect}
      FROM ${questionAnswers}
      WHERE ${questionAnswers.questionRevisionId} = ${sourceRevisionId}
      ORDER BY ${questionAnswers.createdAt}, ${questionAnswers.id}
    `,
  }),
  copyReferences: SqlSchema.void({
    Request: Schema.Struct({
      revisionId: QuestionRevisionId,
      sourceRevisionId: QuestionRevisionId,
    }),
    execute: ({ revisionId, sourceRevisionId }) => sql`
      INSERT INTO ${questionReferences} (${Table.names(
        questionReferences.writtenRevisionId,
        questionReferences.position,
        questionReferences.documentId,
        questionReferences.address,
        questionReferences.pdfPage,
        questionReferences.kind,
        questionReferences.isCritical,
      )})
      SELECT ${revisionId}, ${questionReferences.position}, ${questionReferences.documentId}, ${questionReferences.address}, ${questionReferences.pdfPage}, ${questionReferences.kind}, ${questionReferences.isCritical}
      FROM ${questionReferences}
      WHERE ${questionReferences.writtenRevisionId} = ${sourceRevisionId}
    `,
  }),
  saveDraft: SqlSchema.findOne({
    Request: Schema.Struct({
      revisionId: QuestionRevisionId,
      replaceClassification: Schema.Boolean,
      ...questionRevisions.updateSchema('body', 'explanation', 'classification').fields,
    }),
    Result: savedDraft.Result,
    execute: ({ revisionId, body, replaceClassification, explanation, classification }) => sql`
      UPDATE ${questionRevisions}
      SET ${Table.names(questionRevisions.body)} = ${body},
        ${Table.names(questionRevisions.explanation)} = ${explanation}::jsonb,
        ${Table.names(questionRevisions.classification)} = CASE WHEN ${replaceClassification} THEN ${classification}::jsonb ELSE ${questionRevisions.classification} END,

        ${Table.names(questionRevisions.draftVersion)} = ${questionRevisions.draftVersion} + 1,
        ${Table.names(questionRevisions.claimedBy)} = NULL,
        ${Table.names(questionRevisions.claimClient)} = NULL,
        ${Table.names(questionRevisions.claimUntil)} = NULL,
        ${Table.names(questionRevisions.reviewedBy)} = NULL,
        ${Table.names(questionRevisions.review)} = NULL,
        ${Table.names(questionRevisions.verifiedAt)} = NULL,
        ${Table.names(questionRevisions.verifiedBy)} = NULL,
        ${Table.names(questionRevisions.verificationReasoning)} = NULL
      WHERE ${questionRevisions.id} = ${revisionId}
        AND ${questionRevisions.publishedAt} IS NULL
      RETURNING ${savedDraft.columns}
    `,
  }),
  deleteAnswers: SqlSchema.void({
    Request: QuestionRevisionId,
    execute: revisionId => sql`
      DELETE FROM ${questionAnswers}
      WHERE ${questionAnswers.questionRevisionId} = ${revisionId}
    `,
  }),
  deleteReferences: SqlSchema.void({
    Request: QuestionRevisionId,
    execute: revisionId => sql`
      DELETE FROM ${questionReferences}
      WHERE ${questionReferences.writtenRevisionId} = ${revisionId}
    `,
  }),
  recordVerification: SqlSchema.void({
    Request: Schema.Struct({
      revisionId: QuestionRevisionId,
      ...questionRevisions.updateSchema(
        'review',
        'reviewedBy',
        'verifiedAt',
        'verifiedBy',
        'verificationReasoning',
      ).fields,
    }),
    execute: ({ revisionId, ...changes }) => sql`
      UPDATE ${questionRevisions}
      SET ${Table.names(questionRevisions.claimedBy)} = NULL,
        ${Table.names(questionRevisions.claimClient)} = NULL,
        ${Table.names(questionRevisions.claimUntil)} = NULL,
        ${sql.update(changes)}
      WHERE ${questionRevisions.id} = ${revisionId}
        AND ${questionRevisions.publishedAt} IS NULL
    `,
  }),
  publishDraft: SqlSchema.void({
    Request: Schema.Struct({
      revisionId: QuestionRevisionId,
      changeKind: RecordedChangeKind,
      substantiveRevisionId: QuestionRevisionId,
    }),
    execute: ({ revisionId, changeKind, substantiveRevisionId }) => sql`
      UPDATE ${questionRevisions}
      SET ${Table.names(questionRevisions.changeKind)} = ${changeKind},
        ${Table.names(questionRevisions.publishedAt)} = clock_timestamp(),
        ${Table.names(questionRevisions.substantiveRevisionId)} = ${substantiveRevisionId}
      WHERE ${questionRevisions.id} = ${revisionId}
        AND ${questionRevisions.publishedAt} IS NULL
    `,
  }),
  withdrawRevision: SqlSchema.void({
    Request: Schema.Struct({ revisionId: QuestionRevisionId, reason: WithdrawalReason }),
    execute: ({ revisionId, reason }) => sql`
      UPDATE ${questionRevisions}
      SET ${Table.names(questionRevisions.withdrawnAt)} = clock_timestamp(),
        ${Table.names(questionRevisions.withdrawalReason)} = ${reason}
      WHERE ${questionRevisions.id} = ${revisionId}
        AND ${questionRevisions.publishedAt} IS NOT NULL
        AND ${questionRevisions.withdrawnAt} IS NULL
    `,
  }),
  deleteDraftRevision: SqlSchema.void({
    Request: QuestionRevisionId,
    execute: revisionId => sql`
      DELETE FROM ${questionRevisions}
      WHERE ${questionRevisions.id} = ${revisionId}
        AND ${questionRevisions.publishedAt} IS NULL
    `,
  }),
  findUnpublishedDraft: SqlSchema.findOne({
    Request: WrittenQuestionId,
    Result: createdDraft.Result,
    execute: questionId => sql`
      SELECT ${createdDraft.columns}
      FROM ${questionRevisions}
      WHERE ${questionRevisions.questionId} = ${questionId}
        AND ${questionRevisions.publishedAt} IS NULL
      LIMIT 1
    `,
  }),
  clearCurrentRevision: SqlSchema.void({
    Request: WrittenQuestionId,
    execute: questionId => sql`
      UPDATE ${writtenQuestions}
      SET ${Table.names(writtenQuestions.currentRevisionId)} = NULL
      WHERE ${writtenQuestions.id} = ${questionId}
    `,
  }),
  deleteAssignments: SqlSchema.void({
    Request: WrittenQuestionId,
    execute: questionId => sql`
      DELETE FROM ${pathQuestions}
      WHERE ${pathQuestions.questionId} = ${questionId}
    `,
  }),
  deleteQuestion: SqlSchema.void({
    Request: WrittenQuestionId,
    execute: questionId => sql`
      DELETE FROM ${writtenQuestions}
      WHERE ${writtenQuestions.id} = ${questionId}
    `,
  }),
  assignPath: SqlSchema.void({
    Request: pathQuestions.insertSchema('qualificationPathId', 'documentId', 'questionId'),
    execute: values => sql`INSERT INTO ${pathQuestions} ${sql.insert(values)}`,
  }),
  assignDocument: SqlSchema.findAll({
    Request: Schema.Struct({
      pathId: QualificationPathId,
      documentIds: Schema.NonEmptyArray(ReferenceDocumentId),
    }),
    Result: assignedQuestion.Result,
    execute: ({ pathId, documentIds }) => sql`
      INSERT INTO ${pathQuestions} (${Table.names(
        pathQuestions.qualificationPathId,
        pathQuestions.documentId,
        pathQuestions.questionId,
      )})
      SELECT ${pathId}, ${writtenQuestions.documentId}, ${writtenQuestions.id}
      FROM ${writtenQuestions}
      WHERE ${writtenQuestions.documentId} IN ${sql.in(documentIds)}
      ON CONFLICT DO NOTHING
      RETURNING ${assignedQuestion.columns}
    `,
  }),
  unassignPath: SqlSchema.void({
    Request: Schema.Struct({ questionId: WrittenQuestionId, pathId: QualificationPathId }),
    execute: ({ questionId, pathId }) => sql`
      DELETE FROM ${pathQuestions}
      WHERE ${pathQuestions.questionId} = ${questionId}
        AND ${pathQuestions.qualificationPathId} = ${pathId}
    `,
  }),
  addPathChange: SqlSchema.void({
    Request: writtenQuestionPathChanges.insertSchema(
      'questionId',
      'qualificationPathId',
      'actorId',
      'change',
      'changedAt',
    ),
    execute: values => sql`INSERT INTO ${writtenQuestionPathChanges} ${sql.insert(values)}`,
  }),
})
