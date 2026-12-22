import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { OralKnowledgeCheckRevisionId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import {
  OralQuestionCategoryId,
  PathOralCategoryPosition,
} from '@inzpro/domain/modules/learning-content/oral-question-category'
import { WithdrawalReason } from '@inzpro/domain/modules/learning-content/question-draft'
import {
  RevisionChangeKind,
  substantiveChange,
} from '@inzpro/domain/modules/learning-content/question-revision'
import {
  PathDocumentPosition,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import {
  oralKnowledgeCheckOptions,
  oralKnowledgeCheckRevisions,
  oralKnowledgeChecks,
  oralQuestionCategories,
  oralQuestionRegionalLinks,
  oralQuestions,
  oralRevisions,
  pathOralCategories,
  pathOralQuestions,
  pathQuestions,
  questionAnswers,
  questionReferences,
  questionRevisions,
  writtenQuestions,
} from '~backend/database/tables/learning-content.js'
import {
  documentEditions,
  documentSectionContents,
  pathDocuments,
  referenceDocuments,
  sectionRelocations,
} from '~backend/database/tables/sources.js'
import { contentAssets } from '~backend/database/tables/storage.js'

const written = writtenQuestions.as('q')

const writtenCurrent = questionRevisions.as('r')

const oral = oralQuestions.as('q')

const oralCurrent = oralRevisions.as('r')

const nextDocument = Table.select({
  position: Table.expression(PathDocumentPosition)`COALESCE(MAX(${pathDocuments.position}), 0) + 1`,
})

const nextOralCategory = Table.select({
  position: Table.expression(
    PathOralCategoryPosition,
  )`COALESCE(MAX(${pathOralCategories.position}), 0) + 1`,
})

const existingRow = Schema.Struct({})

export const makeLearningContentStatements = (sql: SqlClient.SqlClient) => ({
  addAsset: SqlSchema.void({
    Request: contentAssets.insertSchema(
      'id',
      'storageKey',
      'mediaType',
      'width',
      'height',
      'sizeBytes',
      'pageCount',
    ),
    execute: values => sql`INSERT INTO ${contentAssets} ${sql.insert(values)}`,
  }),
  addDocument: SqlSchema.void({
    Request: referenceDocuments.insertSchema(
      'id',
      'kind',
      'code',
      'abbreviation',
      'title',
      'description',
    ),
    execute: values => sql`INSERT INTO ${referenceDocuments} ${sql.insert(values)}`,
  }),
  addEdition: SqlSchema.void({
    Request: Schema.Struct({
      ...documentEditions.insertSchema(
        'id',
        'documentId',
        'label',
        'textKind',
        'effectiveFrom',
        'externalUrl',
        'pdfAssetId',
        'availability',
        'downloadable',
      ).fields,
      published: Schema.Boolean,
    }),
    execute: edition => {
      const publishedAt = edition.published ? sql`clock_timestamp()` : sql`NULL`

      return sql`
        INSERT INTO ${documentEditions} (${Table.names(
          documentEditions.id,
          documentEditions.documentId,
          documentEditions.label,
          documentEditions.textKind,
          documentEditions.effectiveFrom,
          documentEditions.externalUrl,
          documentEditions.pdfAssetId,
          documentEditions.availability,
          documentEditions.downloadable,
          documentEditions.publishedAt,
        )})
        VALUES (${edition.id}, ${edition.documentId}, ${edition.label}, ${edition.textKind}, ${edition.effectiveFrom}, ${edition.externalUrl}, ${edition.pdfAssetId}, ${edition.availability}, ${edition.downloadable}, ${publishedAt})
      `
    },
  }),
  addEditionSections: SqlSchema.void({
    Request: Schema.NonEmptyArray(
      documentSectionContents.insertSchema(
        'editionId',
        'address',
        'parentAddress',
        'position',
        'title',
        'marker',
        'status',
        'content',
      ),
    ),
    execute: values => sql`INSERT INTO ${documentSectionContents} ${sql.insert(values)}`,
  }),
  saveSectionContent: SqlSchema.void({
    Request: documentSectionContents.insertSchema(
      'editionId',
      'address',
      'parentAddress',
      'position',
      'title',
      'marker',
      'status',
      'content',
    ),
    execute: values => sql`
      INSERT INTO ${documentSectionContents} ${sql.insert(values)}
      ON CONFLICT (${Table.names(documentSectionContents.editionId, documentSectionContents.address)})
      DO UPDATE SET ${Table.assignExcluded(
        documentSectionContents.parentAddress,
        documentSectionContents.position,
        documentSectionContents.title,
        documentSectionContents.marker,
        documentSectionContents.status,
        documentSectionContents.content,
      )}
    `,
  }),
  publishEdition: SqlSchema.void({
    Request: DocumentEditionId,
    execute: editionId => sql`
      UPDATE ${documentEditions}
      SET ${Table.names(documentEditions.publishedAt)} = clock_timestamp()
      WHERE ${documentEditions.id} = ${editionId}
        AND ${documentEditions.publishedAt} IS NULL
    `,
  }),
  addSectionRelocation: SqlSchema.void({
    Request: sectionRelocations.insertSchema(
      'editionId',
      'fromEditionId',
      'fromAddress',
      'toAddress',
      'reason',
    ),
    execute: values => sql`INSERT INTO ${sectionRelocations} ${sql.insert(values)}`,
  }),
  makeCurrentEdition: SqlSchema.void({
    Request: Schema.Struct({ documentId: ReferenceDocumentId, editionId: DocumentEditionId }),
    execute: ({ documentId, editionId }) => sql`
      UPDATE ${referenceDocuments}
      SET ${Table.names(referenceDocuments.currentEditionId)} = ${editionId}
      WHERE ${referenceDocuments.id} = ${documentId}
    `,
  }),
  findNextDocumentPosition: SqlSchema.findOne({
    Request: QualificationPathId,
    Result: nextDocument.Result,
    execute: pathId => sql`
      SELECT ${nextDocument.columns}
      FROM ${pathDocuments}
      WHERE ${pathDocuments.qualificationPathId} = ${pathId}
    `,
  }),
  attachDocument: SqlSchema.void({
    Request: pathDocuments.insertSchema('qualificationPathId', 'documentId', 'position'),
    execute: values => sql`INSERT INTO ${pathDocuments} ${sql.insert(values)}`,
  }),
  attachQuestion: SqlSchema.void({
    Request: pathQuestions.insertSchema('qualificationPathId', 'documentId', 'questionId'),
    execute: values => sql`INSERT INTO ${pathQuestions} ${sql.insert(values)}`,
  }),
  addWrittenQuestion: SqlSchema.void({
    Request: writtenQuestions.insertSchema('id', 'documentId'),
    execute: values => sql`INSERT INTO ${writtenQuestions} ${sql.insert(values)}`,
  }),
  addInitialWrittenRevision: SqlSchema.void({
    Request: questionRevisions.insertSchema(
      'id',
      'questionId',
      'body',
      'explanation',
      'changeKind',
    ),
    execute: ({ id, questionId, body, explanation, changeKind }) => sql`
      INSERT INTO ${questionRevisions} (${Table.names(
        questionRevisions.id,
        questionRevisions.questionId,
        questionRevisions.body,
        questionRevisions.explanation,
        questionRevisions.changeKind,
        questionRevisions.substantiveRevisionId,
      )})
      VALUES (${id}, ${questionId}, ${body}, ${explanation}::jsonb, ${changeKind}, ${id})
    `,
  }),
  addWrittenRevision: SqlSchema.void({
    Request: Schema.Struct({
      ...questionRevisions.insertSchema('id', 'questionId', 'body', 'explanation').fields,
      changeKind: RevisionChangeKind,
    }),
    execute: ({ id, questionId, body, explanation, changeKind }) => {
      const substantiveRevisionId =
        changeKind === substantiveChange
          ? sql`${id}::uuid`
          : sql`(
              SELECT ${writtenCurrent.substantiveRevisionId}
              FROM ${written}
              JOIN ${writtenCurrent} ON ${writtenCurrent.id} = ${written.currentRevisionId}
              WHERE ${written.id} = ${questionId}
            )`

      return sql`
        INSERT INTO ${questionRevisions} (${Table.names(
          questionRevisions.id,
          questionRevisions.questionId,
          questionRevisions.body,
          questionRevisions.explanation,
          questionRevisions.changeKind,
          questionRevisions.substantiveRevisionId,
        )})
        VALUES (${id}, ${questionId}, ${body}, ${explanation}::jsonb, ${changeKind}, ${substantiveRevisionId})
      `
    },
  }),
  addAnswer: SqlSchema.void({
    Request: questionAnswers.insertSchema('id', 'questionRevisionId', 'text', 'isCorrect'),
    execute: values => sql`INSERT INTO ${questionAnswers} ${sql.insert(values)}`,
  }),
  addReference: SqlSchema.void({
    Request: questionReferences.insertSchema(
      'writtenRevisionId',
      'oralRevisionId',
      'position',
      'documentId',
      'address',
      'pdfPage',
      'kind',
      'isCritical',
    ),
    execute: values => sql`INSERT INTO ${questionReferences} ${sql.insert(values)}`,
  }),
  appendWrittenReference: SqlSchema.void({
    Request: Schema.Struct({
      revisionId: QuestionRevisionId,
      ...questionReferences.insertSchema('documentId', 'address', 'pdfPage', 'kind', 'isCritical')
        .fields,
    }),
    execute: ({ revisionId, documentId, address, pdfPage, kind, isCritical }) => sql`
      INSERT INTO ${questionReferences} (${Table.names(
        questionReferences.writtenRevisionId,
        questionReferences.position,
        questionReferences.documentId,
        questionReferences.address,
        questionReferences.pdfPage,
        questionReferences.kind,
        questionReferences.isCritical,
      )})
      SELECT ${revisionId}, COALESCE(MAX(${questionReferences.position}), 0) + 1, ${documentId}, ${address}, ${pdfPage}, ${kind}, ${isCritical}
      FROM ${questionReferences}
      WHERE ${questionReferences.writtenRevisionId} = ${revisionId}
    `,
  }),
  publishWrittenRevision: SqlSchema.void({
    Request: QuestionRevisionId,
    execute: revisionId => sql`
      UPDATE ${questionRevisions}
      SET ${Table.names(questionRevisions.publishedAt)} = clock_timestamp()
      WHERE ${questionRevisions.id} = ${revisionId}
    `,
  }),
  makeCurrentWrittenRevision: SqlSchema.void({
    Request: writtenQuestions.updateSchema('id', 'currentRevisionId'),
    execute: ({ id, ...changes }) => sql`
      UPDATE ${writtenQuestions}
      SET ${sql.update(changes)}
      WHERE ${writtenQuestions.id} = ${id}
    `,
  }),
  withdrawWrittenRevision: SqlSchema.void({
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
  addOralCategory: SqlSchema.void({
    Request: oralQuestionCategories.insertSchema('id', 'name'),
    execute: values => sql`INSERT INTO ${oralQuestionCategories} ${sql.insert(values)}`,
  }),
  addOralQuestion: SqlSchema.void({
    Request: oralQuestions.insertSchema('id', 'categoryId', 'categoryPosition'),
    execute: values => sql`INSERT INTO ${oralQuestions} ${sql.insert(values)}`,
  }),
  addInitialOralRevision: SqlSchema.void({
    Request: oralRevisions.insertSchema('id', 'questionId', 'body', 'answer', 'changeKind'),
    execute: ({ id, questionId, body, answer, changeKind }) => sql`
      INSERT INTO ${oralRevisions} (${Table.names(
        oralRevisions.id,
        oralRevisions.questionId,
        oralRevisions.body,
        oralRevisions.answer,
        oralRevisions.changeKind,
        oralRevisions.substantiveRevisionId,
      )})
      VALUES (${id}, ${questionId}, ${body}::jsonb, ${answer}::jsonb, ${changeKind}, ${id})
    `,
  }),
  addOralRevision: SqlSchema.void({
    Request: oralRevisions.insertSchema('id', 'questionId', 'body', 'answer', 'changeKind'),
    execute: ({ id, questionId, body, answer, changeKind }) => {
      const substantiveRevisionId =
        changeKind === substantiveChange
          ? sql`${id}::uuid`
          : sql`(
              SELECT ${oralCurrent.substantiveRevisionId}
              FROM ${oral}
              JOIN ${oralCurrent} ON ${oralCurrent.id} = ${oral.currentRevisionId}
              WHERE ${oral.id} = ${questionId}
            )`

      return sql`
        INSERT INTO ${oralRevisions} (${Table.names(
          oralRevisions.id,
          oralRevisions.questionId,
          oralRevisions.body,
          oralRevisions.answer,
          oralRevisions.changeKind,
          oralRevisions.substantiveRevisionId,
        )})
        VALUES (${id}, ${questionId}, ${body}::jsonb, ${answer}::jsonb, ${changeKind}, ${substantiveRevisionId})
      `
    },
  }),
  publishOralRevision: SqlSchema.void({
    Request: OralRevisionId,
    execute: revisionId => sql`
      UPDATE ${oralRevisions}
      SET ${Table.names(oralRevisions.publishedAt)} = clock_timestamp()
      WHERE ${oralRevisions.id} = ${revisionId}
    `,
  }),
  makeCurrentOralRevision: SqlSchema.void({
    Request: oralQuestions.updateSchema('id', 'currentRevisionId'),
    execute: ({ id, ...changes }) => sql`
      UPDATE ${oralQuestions}
      SET ${sql.update(changes)}
      WHERE ${oralQuestions.id} = ${id}
    `,
  }),
  editOralRevision: SqlSchema.void({
    Request: Schema.Struct({
      revisionId: OralRevisionId,
      ...oralRevisions.updateSchema('body', 'answer').fields,
    }),
    execute: ({ revisionId, body, answer }) => sql`
      UPDATE ${oralRevisions}
      SET ${Table.names(oralRevisions.body)} = ${body}::jsonb,
        ${Table.names(oralRevisions.answer)} = ${answer}::jsonb
      WHERE ${oralRevisions.id} = ${revisionId}
    `,
  }),
  withdrawOralRevision: SqlSchema.void({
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
  findOralCategory: SqlSchema.findOneOption({
    Request: Schema.Struct({
      pathId: QualificationPathId,
      categoryId: OralQuestionCategoryId,
    }),
    Result: existingRow,
    execute: ({ pathId, categoryId }) => sql`
      SELECT 1
      FROM ${pathOralCategories}
      WHERE ${pathOralCategories.qualificationPathId} = ${pathId}
        AND ${pathOralCategories.categoryId} = ${categoryId}
      LIMIT 1
    `,
  }),
  findNextOralCategoryPosition: SqlSchema.findOne({
    Request: QualificationPathId,
    Result: nextOralCategory.Result,
    execute: pathId => sql`
      SELECT ${nextOralCategory.columns}
      FROM ${pathOralCategories}
      WHERE ${pathOralCategories.qualificationPathId} = ${pathId}
    `,
  }),
  attachOralCategory: SqlSchema.void({
    Request: pathOralCategories.insertSchema('qualificationPathId', 'categoryId', 'position'),
    execute: values => sql`INSERT INTO ${pathOralCategories} ${sql.insert(values)}`,
  }),
  assignOralQuestion: SqlSchema.void({
    Request: pathOralQuestions.insertSchema('qualificationPathId', 'categoryId', 'questionId'),
    execute: values => sql`INSERT INTO ${pathOralQuestions} ${sql.insert(values)}`,
  }),
  addRegionalLink: SqlSchema.void({
    Request: oralQuestionRegionalLinks.insertSchema(
      'questionId',
      'districtChamberId',
      'sourceKind',
      'recordedAt',
    ),
    execute: values => sql`INSERT INTO ${oralQuestionRegionalLinks} ${sql.insert(values)}`,
  }),
  addKnowledgeCheck: SqlSchema.void({
    Request: oralKnowledgeChecks.insertSchema('id', 'questionId'),
    execute: values => sql`INSERT INTO ${oralKnowledgeChecks} ${sql.insert(values)}`,
  }),
  addKnowledgeCheckRevision: SqlSchema.void({
    Request: oralKnowledgeCheckRevisions.insertSchema(
      'id',
      'knowledgeCheckId',
      'questionId',
      'oralRevisionId',
      'format',
      'prompt',
      'explanation',
    ),
    execute: ({ explanation, ...values }) => sql`
      INSERT INTO ${oralKnowledgeCheckRevisions} (${Table.names(
        oralKnowledgeCheckRevisions.id,
        oralKnowledgeCheckRevisions.knowledgeCheckId,
        oralKnowledgeCheckRevisions.questionId,
        oralKnowledgeCheckRevisions.oralRevisionId,
        oralKnowledgeCheckRevisions.format,
        oralKnowledgeCheckRevisions.prompt,
        oralKnowledgeCheckRevisions.explanation,
      )})
      VALUES (${values.id}, ${values.knowledgeCheckId}, ${values.questionId}, ${values.oralRevisionId}, ${values.format}, ${values.prompt}, ${explanation}::jsonb)
    `,
  }),
  addKnowledgeCheckOptions: SqlSchema.void({
    Request: Schema.NonEmptyArray(
      oralKnowledgeCheckOptions.insertSchema(
        'id',
        'knowledgeCheckRevisionId',
        'optionPosition',
        'text',
        'isCorrect',
      ),
    ),
    execute: rows => sql`INSERT INTO ${oralKnowledgeCheckOptions} ${sql.insert(rows)}`,
  }),
  publishKnowledgeCheckRevision: SqlSchema.void({
    Request: OralKnowledgeCheckRevisionId,
    execute: revisionId => sql`
      UPDATE ${oralKnowledgeCheckRevisions}
      SET ${Table.names(oralKnowledgeCheckRevisions.publishedAt)} = clock_timestamp()
      WHERE ${oralKnowledgeCheckRevisions.id} = ${revisionId}
    `,
  }),
  makeCurrentKnowledgeCheckRevision: SqlSchema.void({
    Request: oralKnowledgeChecks.updateSchema('id', 'currentRevisionId'),
    execute: ({ id, ...changes }) => sql`
      UPDATE ${oralKnowledgeChecks}
      SET ${sql.update(changes)}
      WHERE ${oralKnowledgeChecks.id} = ${id}
    `,
  }),
})
