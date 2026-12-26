import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  OralKnowledgeCheckId,
  OralKnowledgeCheckRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { WithdrawalReason } from '@inzpro/domain/modules/learning-content/question-draft'
import { AnyRichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  oralKnowledgeCheckOptions,
  oralKnowledgeCheckRevisions,
  oralKnowledgeChecks,
  oralQuestions,
  oralRevisions,
} from '~backend/database/tables/learning-content.js'
import * as Table from '~backend/runtime/database/Table.js'

const checks = oralKnowledgeChecks.as('k')

const questions = oralQuestions.as('q')

const oral = oralRevisions.as('oral')

const current = oralKnowledgeCheckRevisions.as('current')

const basis = oralRevisions.as('basis')

const draft = oralKnowledgeCheckRevisions.as('draft')

const editableCheck = Table.select({
  currentRevisionId: checks.currentRevisionId,
  published: Table.expression(Schema.Boolean)`${current.publishedAt} IS NOT NULL`,
  withdrawn: Table.expression(Schema.Boolean)`${current.withdrawnAt} IS NOT NULL`,
  outdated: Table.expression(
    Schema.Boolean,
  )`(${basis.substantiveRevisionId} <> ${oral.substantiveRevisionId}) IS TRUE`,
  draftRevisionId: Table.nullable(draft.id),
  draftVersion: Table.nullable(draft.draftVersion),
})

const EditableCheckRecord = Schema.Struct({
  ...editableCheck.Result.fields,
  currentRevisionId: OralKnowledgeCheckRevisionId,
})

const createdCheck = Table.select(oralKnowledgeChecks.pick('id'))

const createdDraft = Table.select({
  revisionId: oralKnowledgeCheckRevisions.id,
  version: oralKnowledgeCheckRevisions.draftVersion,
})

const savedDraft = Table.select({ version: oralKnowledgeCheckRevisions.draftVersion })

const publication = Table.select({
  published: Table.expression(
    Schema.Boolean,
  )`${oralKnowledgeCheckRevisions.publishedAt} IS NOT NULL`,
  withdrawn: Table.expression(
    Schema.Boolean,
  )`${oralKnowledgeCheckRevisions.withdrawnAt} IS NOT NULL`,
})

const publishableRevision = Table.select(oralKnowledgeCheckRevisions.pick('format', 'explanation'))

const PublishableRecord = Schema.Struct({
  ...publishableRevision.Result.fields,
  explanation: AnyRichContent,
})

const option = Table.select(oralKnowledgeCheckOptions.pick('text', 'isCorrect'))

export const makeKnowledgeCheckStatements = (sql: SqlClient.SqlClient) => ({
  lockCheck: SqlSchema.void({
    Request: OralKnowledgeCheckId,
    execute: checkId => sql`
      SELECT ${oralKnowledgeChecks.id}
      FROM ${oralKnowledgeChecks}
      WHERE ${oralKnowledgeChecks.id} = ${checkId}
      FOR NO KEY UPDATE
    `,
  }),
  findRevisionPublication: SqlSchema.findOneOption({
    Request: Schema.Struct({
      checkId: OralKnowledgeCheckId,
      revisionId: OralKnowledgeCheckRevisionId,
    }),
    Result: publication.Result,
    execute: ({ checkId, revisionId }) => sql`
      SELECT ${publication.columns}
      FROM ${oralKnowledgeCheckRevisions}
      WHERE ${oralKnowledgeCheckRevisions.id} = ${revisionId}
        AND ${oralKnowledgeCheckRevisions.knowledgeCheckId} = ${checkId}
      LIMIT 1
    `,
  }),
  findEditableCheck: SqlSchema.findOneOption({
    Request: Schema.Struct({ questionId: OralQuestionId, checkId: OralKnowledgeCheckId }),
    Result: EditableCheckRecord,
    execute: ({ questionId, checkId }) => sql`
      SELECT ${editableCheck.columns}
      FROM ${checks}
      JOIN ${questions} ON ${questions.id} = ${checks.questionId}
      JOIN ${oral} ON ${oral.id} = ${questions.currentRevisionId}
      JOIN ${current} ON ${current.id} = ${checks.currentRevisionId}
      JOIN ${basis} ON ${basis.id} = ${current.oralRevisionId}
      LEFT JOIN ${draft} ON ${draft.knowledgeCheckId} = ${checks.id}
        AND ${draft.publishedAt} IS NULL
      WHERE ${checks.id} = ${checkId}
        AND ${checks.questionId} = ${questionId}
      LIMIT 1
    `,
  }),
  addCheck: SqlSchema.findOne({
    Request: oralKnowledgeChecks.insertSchema('questionId'),
    Result: createdCheck.Result,
    execute: values => sql`
      INSERT INTO ${oralKnowledgeChecks} ${sql.insert(values)}
      RETURNING ${createdCheck.columns}
    `,
  }),
  addDraft: SqlSchema.findOne({
    Request: oralKnowledgeCheckRevisions.insertSchema(
      'knowledgeCheckId',
      'questionId',
      'oralRevisionId',
      'format',
      'prompt',
      'explanation',
      'authorId',
      'origin',
    ),
    Result: createdDraft.Result,
    execute: ({ explanation, ...values }) => sql`
      INSERT INTO ${oralKnowledgeCheckRevisions} (${Table.names(
        oralKnowledgeCheckRevisions.knowledgeCheckId,
        oralKnowledgeCheckRevisions.questionId,
        oralKnowledgeCheckRevisions.oralRevisionId,
        oralKnowledgeCheckRevisions.format,
        oralKnowledgeCheckRevisions.prompt,
        oralKnowledgeCheckRevisions.explanation,
        oralKnowledgeCheckRevisions.authorId,
        oralKnowledgeCheckRevisions.origin,
      )})
      VALUES (${values.knowledgeCheckId}, ${values.questionId}, ${values.oralRevisionId}, ${values.format}, ${values.prompt}, ${explanation}::jsonb, ${values.authorId}, ${values.origin})
      RETURNING ${createdDraft.columns}
    `,
  }),
  addOptions: SqlSchema.void({
    Request: Schema.NonEmptyArray(
      oralKnowledgeCheckOptions.insertSchema(
        'knowledgeCheckRevisionId',
        'optionPosition',
        'text',
        'isCorrect',
      ),
    ),
    execute: rows => sql`INSERT INTO ${oralKnowledgeCheckOptions} ${sql.insert(rows)}`,
  }),
  makeCurrentRevision: SqlSchema.void({
    Request: oralKnowledgeChecks.updateSchema('id', 'currentRevisionId'),
    execute: ({ id, ...changes }) => sql`
      UPDATE ${oralKnowledgeChecks}
      SET ${sql.update(changes)}
      WHERE ${oralKnowledgeChecks.id} = ${id}
    `,
  }),
  findPublishableRevision: SqlSchema.findOneOption({
    Request: OralKnowledgeCheckRevisionId,
    Result: PublishableRecord,
    execute: revisionId => sql`
      SELECT ${publishableRevision.columns}
      FROM ${oralKnowledgeCheckRevisions}
      WHERE ${oralKnowledgeCheckRevisions.id} = ${revisionId}
        AND ${oralKnowledgeCheckRevisions.publishedAt} IS NULL
      LIMIT 1
    `,
  }),
  findOptions: SqlSchema.findAll({
    Request: OralKnowledgeCheckRevisionId,
    Result: option.Result,
    execute: revisionId => sql`
      SELECT ${option.columns}
      FROM ${oralKnowledgeCheckOptions}
      WHERE ${oralKnowledgeCheckOptions.knowledgeCheckRevisionId} = ${revisionId}
      ORDER BY ${oralKnowledgeCheckOptions.optionPosition}
    `,
  }),
  copyRevision: SqlSchema.findOne({
    Request: Schema.Struct({
      checkId: OralKnowledgeCheckId,
      sourceRevisionId: OralKnowledgeCheckRevisionId,
      oralRevisionId: OralRevisionId,
      authorId: UserId,
    }),
    Result: createdDraft.Result,
    execute: ({ checkId, sourceRevisionId, oralRevisionId, authorId }) => sql`
      INSERT INTO ${oralKnowledgeCheckRevisions} (${Table.names(
        oralKnowledgeCheckRevisions.knowledgeCheckId,
        oralKnowledgeCheckRevisions.questionId,
        oralKnowledgeCheckRevisions.oralRevisionId,
        oralKnowledgeCheckRevisions.format,
        oralKnowledgeCheckRevisions.prompt,
        oralKnowledgeCheckRevisions.explanation,
        oralKnowledgeCheckRevisions.authorId,
        oralKnowledgeCheckRevisions.origin,
      )})
      SELECT ${oralKnowledgeCheckRevisions.knowledgeCheckId}, ${oralKnowledgeCheckRevisions.questionId}, ${oralRevisionId}, ${oralKnowledgeCheckRevisions.format}, ${oralKnowledgeCheckRevisions.prompt}, ${oralKnowledgeCheckRevisions.explanation}, ${authorId}, ${oralKnowledgeCheckRevisions.origin}
      FROM ${oralKnowledgeCheckRevisions}
      WHERE ${oralKnowledgeCheckRevisions.id} = ${sourceRevisionId}
        AND ${oralKnowledgeCheckRevisions.knowledgeCheckId} = ${checkId}
      RETURNING ${createdDraft.columns}
    `,
  }),
  copyOptions: SqlSchema.void({
    Request: Schema.Struct({
      revisionId: OralKnowledgeCheckRevisionId,
      sourceRevisionId: OralKnowledgeCheckRevisionId,
    }),
    execute: ({ revisionId, sourceRevisionId }) => sql`
      INSERT INTO ${oralKnowledgeCheckOptions} (${Table.names(
        oralKnowledgeCheckOptions.knowledgeCheckRevisionId,
        oralKnowledgeCheckOptions.optionPosition,
        oralKnowledgeCheckOptions.text,
        oralKnowledgeCheckOptions.isCorrect,
      )})
      SELECT ${revisionId}, ${oralKnowledgeCheckOptions.optionPosition}, ${oralKnowledgeCheckOptions.text}, ${oralKnowledgeCheckOptions.isCorrect}
      FROM ${oralKnowledgeCheckOptions}
      WHERE ${oralKnowledgeCheckOptions.knowledgeCheckRevisionId} = ${sourceRevisionId}
    `,
  }),
  saveDraft: SqlSchema.findOne({
    Request: Schema.Struct({
      revisionId: OralKnowledgeCheckRevisionId,
      ...oralKnowledgeCheckRevisions.updateSchema(
        'oralRevisionId',
        'format',
        'prompt',
        'explanation',
      ).fields,
    }),
    Result: savedDraft.Result,
    execute: ({ revisionId, oralRevisionId, format, prompt, explanation }) => sql`
      UPDATE ${oralKnowledgeCheckRevisions}
      SET ${Table.names(oralKnowledgeCheckRevisions.oralRevisionId)} = ${oralRevisionId},
        ${Table.names(oralKnowledgeCheckRevisions.format)} = ${format},
        ${Table.names(oralKnowledgeCheckRevisions.prompt)} = ${prompt},
        ${Table.names(oralKnowledgeCheckRevisions.explanation)} = ${explanation}::jsonb,
        ${Table.names(oralKnowledgeCheckRevisions.draftVersion)} = ${oralKnowledgeCheckRevisions.draftVersion} + 1
      WHERE ${oralKnowledgeCheckRevisions.id} = ${revisionId}
        AND ${oralKnowledgeCheckRevisions.publishedAt} IS NULL
      RETURNING ${savedDraft.columns}
    `,
  }),
  deleteOptions: SqlSchema.void({
    Request: OralKnowledgeCheckRevisionId,
    execute: revisionId => sql`
      DELETE FROM ${oralKnowledgeCheckOptions}
      WHERE ${oralKnowledgeCheckOptions.knowledgeCheckRevisionId} = ${revisionId}
    `,
  }),
  deleteDraft: SqlSchema.void({
    Request: OralKnowledgeCheckRevisionId,
    execute: revisionId => sql`
      DELETE FROM ${oralKnowledgeCheckRevisions}
      WHERE ${oralKnowledgeCheckRevisions.id} = ${revisionId}
        AND ${oralKnowledgeCheckRevisions.publishedAt} IS NULL
    `,
  }),
  clearCurrentRevision: SqlSchema.void({
    Request: OralKnowledgeCheckId,
    execute: checkId => sql`
      UPDATE ${oralKnowledgeChecks}
      SET ${Table.names(oralKnowledgeChecks.currentRevisionId)} = NULL
      WHERE ${oralKnowledgeChecks.id} = ${checkId}
    `,
  }),
  deleteRevisions: SqlSchema.void({
    Request: OralKnowledgeCheckId,
    execute: checkId => sql`
      DELETE FROM ${oralKnowledgeCheckRevisions}
      WHERE ${oralKnowledgeCheckRevisions.knowledgeCheckId} = ${checkId}
    `,
  }),
  deleteCheck: SqlSchema.void({
    Request: OralKnowledgeCheckId,
    execute: checkId => sql`
      DELETE FROM ${oralKnowledgeChecks}
      WHERE ${oralKnowledgeChecks.id} = ${checkId}
    `,
  }),
  withdrawRevision: SqlSchema.void({
    Request: Schema.Struct({
      revisionId: OralKnowledgeCheckRevisionId,
      reason: WithdrawalReason,
    }),
    execute: ({ revisionId, reason }) => sql`
      UPDATE ${oralKnowledgeCheckRevisions}
      SET ${Table.names(oralKnowledgeCheckRevisions.withdrawnAt)} = clock_timestamp(),
        ${Table.names(oralKnowledgeCheckRevisions.withdrawalReason)} = ${reason}
      WHERE ${oralKnowledgeCheckRevisions.id} = ${revisionId}
    `,
  }),
  publishDraft: SqlSchema.void({
    Request: Schema.Struct({
      revisionId: OralKnowledgeCheckRevisionId,
      oralRevisionId: OralRevisionId,
    }),
    execute: ({ revisionId, oralRevisionId }) => sql`
      UPDATE ${oralKnowledgeCheckRevisions}
      SET ${Table.names(oralKnowledgeCheckRevisions.oralRevisionId)} = ${oralRevisionId},
        ${Table.names(oralKnowledgeCheckRevisions.publishedAt)} = clock_timestamp()
      WHERE ${oralKnowledgeCheckRevisions.id} = ${revisionId}
        AND ${oralKnowledgeCheckRevisions.publishedAt} IS NULL
    `,
  }),
})
