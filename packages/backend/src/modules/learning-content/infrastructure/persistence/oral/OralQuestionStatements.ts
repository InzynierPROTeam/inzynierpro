import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import {
  OralQuestionCategoryId,
  OralSubcategoryId,
} from '@inzpro/domain/modules/learning-content/oral-question-category'
import {
  QuestionOrigin,
  WithdrawalReason,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { RecordedChangeKind } from '@inzpro/domain/modules/learning-content/question-revision'
import { AnyRichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  oralQuestionRegionalLinks,
  oralQuestions,
  oralRevisions,
  pathOralQuestions,
  questionReferences,
} from '~backend/database/tables/learning-content.js'
import * as Table from '~backend/runtime/database/Table.js'

const questions = oralQuestions.as('q')

const current = oralRevisions.as('current')

const draft = oralRevisions.as('draft')

const editableQuestion = Table.select({
  categoryId: questions.categoryId,
  position: questions.categoryPosition,
  currentRevisionId: questions.currentRevisionId,
  published: Table.expression(Schema.Boolean)`${current.publishedAt} IS NOT NULL`,
  withdrawn: Table.expression(Schema.Boolean)`${current.withdrawnAt} IS NOT NULL`,
  substantiveRevisionId: current.substantiveRevisionId,
  draftRevisionId: Table.nullable(draft.id),
  draftVersion: Table.nullable(draft.draftVersion),
  draftVerified: Table.expression(Schema.Boolean)`${draft.verifiedAt} IS NOT NULL`,
})

const EditableQuestionRecord = Schema.Struct({
  ...editableQuestion.Result.fields,
  currentRevisionId: OralRevisionId,
  substantiveRevisionId: OralRevisionId,
})

const publication = Table.select({
  published: Table.expression(Schema.Boolean)`${oralRevisions.publishedAt} IS NOT NULL`,
  withdrawn: Table.expression(Schema.Boolean)`${oralRevisions.withdrawnAt} IS NOT NULL`,
})

const PublishableRecord = Schema.Struct({
  body: AnyRichContent,
  answer: AnyRichContent,
  expansion: Schema.OptionFromNullOr(AnyRichContent),
})

const createdQuestion = Table.select(oralQuestions.pick('id'))

const createdDraft = Table.select({
  revisionId: oralRevisions.id,
  version: oralRevisions.draftVersion,
})

const savedDraft = Table.select({ version: oralRevisions.draftVersion })

export const makeOralQuestionStatements = (sql: SqlClient.SqlClient) => ({
  lockQuestion: SqlSchema.void({
    Request: OralQuestionId,
    execute: questionId => sql`
      SELECT ${oralQuestions.id}
      FROM ${oralQuestions}
      WHERE ${oralQuestions.id} = ${questionId}
      FOR NO KEY UPDATE
    `,
  }),
  findEditableQuestion: SqlSchema.findOneOption({
    Request: OralQuestionId,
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
    Request: OralRevisionId,
    Result: PublishableRecord,
    execute: revisionId => sql`
      SELECT ${oralRevisions.body}, ${oralRevisions.answer}, ${oralRevisions.expansion}
      FROM ${oralRevisions}
      WHERE ${oralRevisions.id} = ${revisionId}
        AND ${oralRevisions.publishedAt} IS NULL
        AND NOT EXISTS (
          SELECT 1
          FROM jsonb_array_elements(${oralRevisions.classification}->'importance') AS entry
          WHERE NOT EXISTS (
            SELECT 1
            FROM ${pathOralQuestions}
            WHERE ${pathOralQuestions.questionId} = ${oralRevisions.questionId}
              AND ${pathOralQuestions.qualificationPathId} = (entry->>'pathId')::uuid
          )
        )
      LIMIT 1
    `,
  }),
  findRevisionPublication: SqlSchema.findOneOption({
    Request: Schema.Struct({ questionId: OralQuestionId, revisionId: OralRevisionId }),
    Result: publication.Result,
    execute: ({ questionId, revisionId }) => sql`
      SELECT ${publication.columns}
      FROM ${oralRevisions}
      WHERE ${oralRevisions.id} = ${revisionId}
        AND ${oralRevisions.questionId} = ${questionId}
      LIMIT 1
    `,
  }),
  addQuestion: SqlSchema.findOne({
    Request: Schema.Struct({
      categoryId: OralQuestionCategoryId,
      subcategoryId: Schema.NullOr(OralSubcategoryId),
    }),
    Result: createdQuestion.Result,
    execute: ({ categoryId, subcategoryId }) => sql`
      INSERT INTO ${oralQuestions} (${Table.names(
        oralQuestions.categoryId,
        oralQuestions.subcategoryId,
        oralQuestions.categoryPosition,
      )})
      SELECT ${categoryId},${subcategoryId}, COALESCE(MAX(${oralQuestions.categoryPosition}), 0) + 1
      FROM ${oralQuestions}
      WHERE ${oralQuestions.categoryId} = ${categoryId}
      RETURNING ${createdQuestion.columns}
    `,
  }),
  addDraft: SqlSchema.findOne({
    Request: oralRevisions.insertSchema(
      'questionId',
      'body',
      'bodyText',
      'answer',
      'classification',
      'expansion',
      'authorId',
      'origin',
      'changeKind',
    ),
    Result: createdDraft.Result,
    execute: ({
      questionId,
      body,
      bodyText,
      answer,
      classification,
      expansion,
      authorId,
      origin,
      changeKind,
    }) => sql`
      WITH revision AS (
        SELECT uuidv7() AS id
      )
      INSERT INTO ${oralRevisions} (${Table.names(
        oralRevisions.id,
        oralRevisions.questionId,
        oralRevisions.body,
        oralRevisions.bodyText,
        oralRevisions.answer,
        oralRevisions.classification,
        oralRevisions.expansion,
        oralRevisions.changeKind,
        oralRevisions.substantiveRevisionId,
        oralRevisions.authorId,
        oralRevisions.origin,
      )})
      SELECT revision.id, ${questionId}, ${body}::jsonb, ${bodyText}, ${answer}::jsonb, ${classification}::jsonb, ${expansion}::jsonb, ${changeKind}, revision.id, ${authorId}, ${origin}
      FROM revision
      RETURNING ${createdDraft.columns}
    `,
  }),
  makeCurrentRevision: SqlSchema.void({
    Request: oralQuestions.updateSchema('id', 'currentRevisionId'),
    execute: ({ id, ...changes }) => sql`
      UPDATE ${oralQuestions}
      SET ${sql.update(changes)}
      WHERE ${oralQuestions.id} = ${id}
    `,
  }),
  copyRevisionToDraft: SqlSchema.findOne({
    Request: Schema.Struct({
      sourceRevisionId: OralRevisionId,
      authorId: UserId,
      origin: QuestionOrigin,
    }),
    Result: createdDraft.Result,
    execute: ({ sourceRevisionId, authorId, origin }) => sql`
      WITH revision AS (
        SELECT uuidv7() AS id
      )
      INSERT INTO ${oralRevisions} (${Table.names(
        oralRevisions.id,
        oralRevisions.questionId,
        oralRevisions.body,
        oralRevisions.bodyText,
        oralRevisions.answer,
        oralRevisions.classification,
        oralRevisions.expansion,
        oralRevisions.authorId,
        oralRevisions.origin,
        oralRevisions.substantiveRevisionId,
      )})
      SELECT revision.id, ${oralRevisions.questionId}, ${oralRevisions.body}, ${oralRevisions.bodyText}, ${oralRevisions.answer}, ${oralRevisions.classification}, ${oralRevisions.expansion}, ${authorId}, ${origin}, revision.id
      FROM ${oralRevisions}
      CROSS JOIN revision
      WHERE ${oralRevisions.id} = ${sourceRevisionId}
      RETURNING ${createdDraft.columns}
    `,
  }),
  copyReferences: SqlSchema.void({
    Request: Schema.Struct({ revisionId: OralRevisionId, sourceRevisionId: OralRevisionId }),
    execute: ({ revisionId, sourceRevisionId }) => sql`
      INSERT INTO ${questionReferences} (${Table.names(
        questionReferences.oralRevisionId,
        questionReferences.position,
        questionReferences.documentId,
        questionReferences.address,
        questionReferences.pdfPage,
        questionReferences.kind,
        questionReferences.isCritical,
      )})
      SELECT ${revisionId}, ${questionReferences.position}, ${questionReferences.documentId}, ${questionReferences.address}, ${questionReferences.pdfPage}, ${questionReferences.kind}, ${questionReferences.isCritical}
      FROM ${questionReferences}
      WHERE ${questionReferences.oralRevisionId} = ${sourceRevisionId}
    `,
  }),
  saveDraft: SqlSchema.findOne({
    Request: Schema.Struct({
      revisionId: OralRevisionId,
      replaceClassification: Schema.Boolean,
      replaceExpansion: Schema.Boolean,
      ...oralRevisions.updateSchema('body', 'bodyText', 'answer', 'classification', 'expansion')
        .fields,
    }),
    Result: savedDraft.Result,
    execute: ({
      revisionId,
      body,
      replaceExpansion,
      replaceClassification,
      bodyText,
      answer,
      classification,
      expansion,
    }) => sql`
      UPDATE ${oralRevisions}
      SET ${Table.names(oralRevisions.body)} = ${body}::jsonb,
        ${Table.names(oralRevisions.bodyText)} = ${bodyText},
        ${Table.names(oralRevisions.answer)} = ${answer}::jsonb,
        ${Table.names(oralRevisions.classification)} = CASE WHEN ${replaceClassification} THEN ${classification}::jsonb ELSE ${oralRevisions.classification} END,
        ${Table.names(oralRevisions.expansion)} = CASE WHEN ${replaceExpansion} THEN ${expansion}::jsonb ELSE ${oralRevisions.expansion} END,

        ${Table.names(oralRevisions.draftVersion)} = ${oralRevisions.draftVersion} + 1,
        ${Table.names(oralRevisions.claimedBy)} = NULL,
        ${Table.names(oralRevisions.claimClient)} = NULL,
        ${Table.names(oralRevisions.claimUntil)} = NULL,
        ${Table.names(oralRevisions.reviewedBy)} = NULL,
        ${Table.names(oralRevisions.review)} = NULL,
        ${Table.names(oralRevisions.verifiedAt)} = NULL,
        ${Table.names(oralRevisions.verifiedBy)} = NULL,
        ${Table.names(oralRevisions.verificationReasoning)} = NULL
      WHERE ${oralRevisions.id} = ${revisionId}
        AND ${oralRevisions.publishedAt} IS NULL
      RETURNING ${savedDraft.columns}
    `,
  }),
  deleteReferences: SqlSchema.void({
    Request: OralRevisionId,
    execute: revisionId => sql`
      DELETE FROM ${questionReferences}
      WHERE ${questionReferences.oralRevisionId} = ${revisionId}
    `,
  }),
  recordVerification: SqlSchema.void({
    Request: Schema.Struct({
      revisionId: OralRevisionId,
      ...oralRevisions.updateSchema(
        'review',
        'reviewedBy',
        'verifiedAt',
        'verifiedBy',
        'verificationReasoning',
      ).fields,
    }),
    execute: ({ revisionId, ...changes }) => sql`
      UPDATE ${oralRevisions}
      SET ${Table.names(oralRevisions.claimedBy)} = NULL,
        ${Table.names(oralRevisions.claimClient)} = NULL,
        ${Table.names(oralRevisions.claimUntil)} = NULL,
        ${sql.update(changes)}
      WHERE ${oralRevisions.id} = ${revisionId}
        AND ${oralRevisions.publishedAt} IS NULL
    `,
  }),
  publishDraft: SqlSchema.void({
    Request: Schema.Struct({
      revisionId: OralRevisionId,
      changeKind: RecordedChangeKind,
      substantiveRevisionId: OralRevisionId,
    }),
    execute: ({ revisionId, changeKind, substantiveRevisionId }) => sql`
      UPDATE ${oralRevisions}
      SET ${Table.names(oralRevisions.changeKind)} = ${changeKind},
        ${Table.names(oralRevisions.publishedAt)} = clock_timestamp(),
        ${Table.names(oralRevisions.substantiveRevisionId)} = ${substantiveRevisionId}
      WHERE ${oralRevisions.id} = ${revisionId}
        AND ${oralRevisions.publishedAt} IS NULL
    `,
  }),
  withdrawRevision: SqlSchema.void({
    Request: Schema.Struct({ revisionId: OralRevisionId, reason: WithdrawalReason }),
    execute: ({ revisionId, reason }) => sql`
      UPDATE ${oralRevisions}
      SET ${Table.names(oralRevisions.withdrawnAt)} = clock_timestamp(),
        ${Table.names(oralRevisions.withdrawalReason)} = ${reason}
      WHERE ${oralRevisions.id} = ${revisionId}
        AND ${oralRevisions.publishedAt} IS NOT NULL
        AND ${oralRevisions.withdrawnAt} IS NULL
    `,
  }),
  deleteDraftRevision: SqlSchema.void({
    Request: OralRevisionId,
    execute: revisionId => sql`
      DELETE FROM ${oralRevisions}
      WHERE ${oralRevisions.id} = ${revisionId}
        AND ${oralRevisions.publishedAt} IS NULL
    `,
  }),
  findUnpublishedDraft: SqlSchema.findOne({
    Request: OralQuestionId,
    Result: createdDraft.Result,
    execute: questionId => sql`
      SELECT ${createdDraft.columns}
      FROM ${oralRevisions}
      WHERE ${oralRevisions.questionId} = ${questionId}
        AND ${oralRevisions.publishedAt} IS NULL
      LIMIT 1
    `,
  }),
  clearCurrentRevision: SqlSchema.void({
    Request: OralQuestionId,
    execute: questionId => sql`
      UPDATE ${oralQuestions}
      SET ${Table.names(oralQuestions.currentRevisionId)} = NULL
      WHERE ${oralQuestions.id} = ${questionId}
    `,
  }),
  deleteAssignments: SqlSchema.void({
    Request: OralQuestionId,
    execute: questionId => sql`
      DELETE FROM ${pathOralQuestions}
      WHERE ${pathOralQuestions.questionId} = ${questionId}
    `,
  }),
  deleteRegionalLinks: SqlSchema.void({
    Request: OralQuestionId,
    execute: questionId => sql`
      DELETE FROM ${oralQuestionRegionalLinks}
      WHERE ${oralQuestionRegionalLinks.questionId} = ${questionId}
    `,
  }),
  deleteQuestion: SqlSchema.void({
    Request: OralQuestionId,
    execute: questionId => sql`
      DELETE FROM ${oralQuestions}
      WHERE ${oralQuestions.id} = ${questionId}
    `,
  }),
})
