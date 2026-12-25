import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  OralCategoryPosition,
  OralQuestionId,
  OralRegionalLinkId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import {
  QuestionOrigin,
  WithdrawalReason,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { RecordedChangeKind } from '@inzpro/domain/modules/learning-content/question-revision'
import { RegionalSourceKind } from '@inzpro/domain/modules/learning-content/regional-question-link'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { RecalledQuestionSetId } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { AnyRichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import {
  oralQuestionCategories,
  oralQuestionRegionalLinks,
  oralQuestionStructureChanges,
  oralQuestions,
  oralRevisions,
  pathOralCategories,
  pathOralQuestions,
  questionReferences,
} from '~backend/database/tables/learning-content.js'
import { districtChambers, qualificationPaths } from '~backend/database/tables/qualifications.js'
import { recalledQuestionSets } from '~backend/database/tables/submissions.js'

const questions = oralQuestions.as('q')

const current = oralRevisions.as('current')

const draft = oralRevisions.as('draft')

const categories = oralQuestionCategories.as('c')

const chambers = districtChambers.as('c')

const links = oralQuestionRegionalLinks.as('l')

const recalledSets = recalledQuestionSets.as('s')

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

const lockedCategory = Table.select({ id: categories.id })

const category = Table.select(oralQuestionCategories.pick('id'))

const PublishableRecord = Schema.Struct({ body: AnyRichContent, answer: AnyRichContent })

const categoryPath = Table.select({ pathId: pathOralCategories.qualificationPathId })

const assignedPath = Table.select({ pathId: pathOralQuestions.qualificationPathId })

const createdQuestion = Table.select(oralQuestions.pick('id'))

const createdDraft = Table.select({
  revisionId: oralRevisions.id,
  version: oralRevisions.draftVersion,
})

const savedDraft = Table.select({ version: oralRevisions.draftVersion })

const namedPath = Table.select({ pathId: qualificationPaths.id, name: qualificationPaths.name })

const MovedQuestion = Schema.Struct({
  id: OralQuestionId,
  previousPosition: OralCategoryPosition,
  position: OralCategoryPosition,
})

const RegionalLinkContext = Schema.Struct({
  chamberName: districtChambers.name.schema,
  validSource: Schema.Boolean,
  alreadyLinked: Schema.Boolean,
})

const removedLink = Table.select({ name: chambers.name })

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
  lockQuestionCategory: SqlSchema.findOneOption({
    Request: OralQuestionId,
    Result: lockedCategory.Result,
    execute: questionId => sql`
      SELECT ${lockedCategory.columns}
      FROM ${categories}
      JOIN ${questions} ON ${questions.categoryId} = ${categories.id}
      WHERE ${questions.id} = ${questionId}
      LIMIT 1
      FOR NO KEY UPDATE OF c
    `,
  }),
  findPublishableContent: SqlSchema.findOneOption({
    Request: OralRevisionId,
    Result: PublishableRecord,
    execute: revisionId => sql`
      SELECT ${oralRevisions.body}, ${oralRevisions.answer}
      FROM ${oralRevisions}
      WHERE ${oralRevisions.id} = ${revisionId}
        AND ${oralRevisions.publishedAt} IS NULL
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
  lockCategory: SqlSchema.findOneOption({
    Request: OralQuestionCategoryId,
    Result: category.Result,
    execute: categoryId => sql`
      SELECT ${category.columns}
      FROM ${oralQuestionCategories}
      WHERE ${oralQuestionCategories.id} = ${categoryId}
      FOR NO KEY UPDATE
    `,
  }),
  findCategoryPaths: SqlSchema.findAll({
    Request: OralQuestionCategoryId,
    Result: categoryPath.Result,
    execute: categoryId => sql`
      SELECT ${categoryPath.columns}
      FROM ${pathOralCategories}
      WHERE ${pathOralCategories.categoryId} = ${categoryId}
    `,
  }),
  findAssignedPaths: SqlSchema.findAll({
    Request: OralQuestionId,
    Result: assignedPath.Result,
    execute: questionId => sql`
      SELECT ${assignedPath.columns}
      FROM ${pathOralQuestions}
      WHERE ${pathOralQuestions.questionId} = ${questionId}
    `,
  }),
  addQuestion: SqlSchema.findOne({
    Request: OralQuestionCategoryId,
    Result: createdQuestion.Result,
    execute: categoryId => sql`
      INSERT INTO ${oralQuestions} (${Table.names(
        oralQuestions.categoryId,
        oralQuestions.categoryPosition,
      )})
      SELECT ${categoryId}, COALESCE(MAX(${oralQuestions.categoryPosition}), 0) + 1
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
      'authorId',
      'origin',
      'changeKind',
    ),
    Result: createdDraft.Result,
    execute: ({ questionId, body, bodyText, answer, authorId, origin, changeKind }) => sql`
      WITH revision AS (
        SELECT uuidv7() AS id
      )
      INSERT INTO ${oralRevisions} (${Table.names(
        oralRevisions.id,
        oralRevisions.questionId,
        oralRevisions.body,
        oralRevisions.bodyText,
        oralRevisions.answer,
        oralRevisions.changeKind,
        oralRevisions.substantiveRevisionId,
        oralRevisions.authorId,
        oralRevisions.origin,
      )})
      SELECT revision.id, ${questionId}, ${body}::jsonb, ${bodyText}, ${answer}::jsonb, ${changeKind}, revision.id, ${authorId}, ${origin}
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
        oralRevisions.authorId,
        oralRevisions.origin,
        oralRevisions.substantiveRevisionId,
      )})
      SELECT revision.id, ${oralRevisions.questionId}, ${oralRevisions.body}, ${oralRevisions.bodyText}, ${oralRevisions.answer}, ${authorId}, ${origin}, revision.id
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
      ...oralRevisions.updateSchema('body', 'bodyText', 'answer').fields,
    }),
    Result: savedDraft.Result,
    execute: ({ revisionId, body, bodyText, answer }) => sql`
      UPDATE ${oralRevisions}
      SET ${Table.names(oralRevisions.body)} = ${body}::jsonb,
        ${Table.names(oralRevisions.bodyText)} = ${bodyText},
        ${Table.names(oralRevisions.answer)} = ${answer}::jsonb,
        ${Table.names(oralRevisions.draftVersion)} = ${oralRevisions.draftVersion} + 1,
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
      ...oralRevisions.updateSchema('verifiedAt', 'verifiedBy', 'verificationReasoning').fields,
    }),
    execute: ({ revisionId, ...changes }) => sql`
      UPDATE ${oralRevisions}
      SET ${sql.update(changes)}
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
  findPathNames: SqlSchema.findAll({
    Request: Schema.Array(QualificationPathId),
    Result: namedPath.Result,
    execute: pathIds => sql`
      SELECT ${namedPath.columns}
      FROM ${qualificationPaths}
      WHERE ${qualificationPaths.id} = ANY(${pathIds}::uuid[])
    `,
  }),
  assignPath: SqlSchema.void({
    Request: pathOralQuestions.insertSchema('qualificationPathId', 'categoryId', 'questionId'),
    execute: values => sql`INSERT INTO ${pathOralQuestions} ${sql.insert(values)}`,
  }),
  unassignPath: SqlSchema.void({
    Request: Schema.Struct({ questionId: OralQuestionId, pathId: QualificationPathId }),
    execute: ({ questionId, pathId }) => sql`
      DELETE FROM ${pathOralQuestions}
      WHERE ${pathOralQuestions.questionId} = ${questionId}
        AND ${pathOralQuestions.qualificationPathId} = ${pathId}
    `,
  }),
  moveQuestions: SqlSchema.findAll({
    Request: Schema.Struct({
      id: OralQuestionId,
      categoryId: OralQuestionCategoryId,
      from: Schema.Int,
      to: Schema.Int,
      destination: Schema.Int,
      shift: Schema.Int,
    }),
    Result: MovedQuestion,
    execute: ({ id, categoryId, from, to, destination, shift }) => sql`
      WITH affected AS (
        SELECT ${oralQuestions.id}, ${oralQuestions.categoryPosition} AS previous_position
        FROM ${oralQuestions}
        WHERE ${oralQuestions.categoryId} = ${categoryId}
          AND ${oralQuestions.categoryPosition} BETWEEN ${from} AND ${to}
      )
      UPDATE ${questions}
      SET ${Table.names(oralQuestions.categoryPosition)} = CASE
        WHEN ${questions.id} = ${id} THEN ${destination}
        ELSE affected.previous_position + ${shift}
      END
      FROM affected
      WHERE ${questions.id} = affected.id
      RETURNING ${questions.id}, affected.previous_position, ${questions.categoryPosition} AS position
    `,
  }),
  findRegionalLinkContext: SqlSchema.findOneOption({
    Request: Schema.Struct({
      questionId: OralQuestionId,
      districtChamberId: DistrictChamberId,
      recalledSetId: Schema.OptionFromNullOr(RecalledQuestionSetId),
      sourceKind: Schema.OptionFromNullOr(RegionalSourceKind),
    }),
    Result: RegionalLinkContext,
    execute: ({ questionId, districtChamberId, recalledSetId, sourceKind }) => sql`
      SELECT ${chambers.name} AS chamber_name,
        (
          ${recalledSetId}::uuid IS NULL
          OR EXISTS (
            SELECT 1
            FROM ${recalledSets}
            WHERE ${recalledSets.id} = ${recalledSetId}
              AND ${recalledSets.districtChamberId} = ${chambers.id}
              AND ${recalledSets.examPart} = 'oral'
          )
        ) AS valid_source,
        EXISTS (
          SELECT 1
          FROM ${links}
          WHERE ${links.questionId} = ${questionId}
            AND ${links.districtChamberId} = ${chambers.id}
            AND ${links.recalledQuestionSetId} IS NOT DISTINCT FROM ${recalledSetId}::uuid
            AND ${links.sourceKind} IS NOT DISTINCT FROM ${sourceKind}::text
        ) AS already_linked
      FROM ${chambers}
      WHERE ${chambers.id} = ${districtChamberId}
      LIMIT 1
    `,
  }),
  addRegionalLink: SqlSchema.void({
    Request: oralQuestionRegionalLinks.insertSchema(
      'questionId',
      'districtChamberId',
      'sourceKind',
      'recalledQuestionSetId',
    ),
    execute: values => sql`INSERT INTO ${oralQuestionRegionalLinks} ${sql.insert(values)}`,
  }),
  removeRegionalLink: SqlSchema.findOneOption({
    Request: Schema.Struct({ questionId: OralQuestionId, linkId: OralRegionalLinkId }),
    Result: removedLink.Result,
    execute: ({ questionId, linkId }) => sql`
      DELETE FROM ${links}
      USING ${chambers}
      WHERE ${links.id} = ${linkId}
        AND ${links.questionId} = ${questionId}
        AND ${chambers.id} = ${links.districtChamberId}
      RETURNING ${removedLink.columns}
    `,
  }),
  addStructureChange: SqlSchema.void({
    Request: oralQuestionStructureChanges.insertSchema(
      'questionId',
      'actorId',
      'changedAt',
      'kind',
      'label',
      'previousPosition',
      'position',
    ),
    execute: values => sql`INSERT INTO ${oralQuestionStructureChanges} ${sql.insert(values)}`,
  }),
})
