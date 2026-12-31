import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { OralKnowledgeCheckRevisionId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { RecalledQuestionSetId } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { Effect, Schema } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'
import {
  oralKnowledgeCheckRevisions,
  oralRevisions,
  questionReferences,
  questionRevisions,
} from '~backend/database/tables/learning-content.js'
import { documentSectionContents, sectionRelocations } from '~backend/database/tables/sources.js'
import { recalledQuestionSets } from '~backend/database/tables/submissions.js'
import { writtenQuestionCoverage } from '~backend/database/tables/written-study.js'
import * as Table from '~backend/runtime/database/Table.js'

const coverage = Table.select(writtenQuestionCoverage.pick('questionRevisionId'))

const recalledSet = Table.select(recalledQuestionSets.pick('id'))

const makeStatements = (sql: SqlClient.SqlClient) => ({
  rewriteWrittenRevision: SqlSchema.void({
    Request: QuestionRevisionId,
    execute: id => sql`
      UPDATE ${questionRevisions} SET ${Table.names(questionRevisions.body)} = 'rewritten'
      WHERE ${questionRevisions.id} = ${id}
    `,
  }),
  deleteWrittenRevision: SqlSchema.void({
    Request: QuestionRevisionId,
    execute: id => sql`DELETE FROM ${questionRevisions} WHERE ${questionRevisions.id} = ${id}`,
  }),
  rewriteOralRevision: SqlSchema.void({
    Request: OralRevisionId,
    execute: id => sql`
      UPDATE ${oralRevisions} SET ${Table.names(oralRevisions.bodyText)} = 'rewritten'
      WHERE ${oralRevisions.id} = ${id}
    `,
  }),
  deleteOralRevision: SqlSchema.void({
    Request: OralRevisionId,
    execute: id => sql`DELETE FROM ${oralRevisions} WHERE ${oralRevisions.id} = ${id}`,
  }),
  rewriteCheckRevision: SqlSchema.void({
    Request: OralKnowledgeCheckRevisionId,
    execute: id => sql`
      UPDATE ${oralKnowledgeCheckRevisions}
      SET ${Table.names(oralKnowledgeCheckRevisions.prompt)} = 'rewritten'
      WHERE ${oralKnowledgeCheckRevisions.id} = ${id}
    `,
  }),
  deleteCheckRevision: SqlSchema.void({
    Request: OralKnowledgeCheckRevisionId,
    execute: id => sql`
      DELETE FROM ${oralKnowledgeCheckRevisions} WHERE ${oralKnowledgeCheckRevisions.id} = ${id}
    `,
  }),
  rewriteReferences: SqlSchema.void({
    Request: QuestionRevisionId,
    execute: id => sql`
      UPDATE ${questionReferences} SET ${Table.names(questionReferences.isCritical)} = false
      WHERE ${questionReferences.writtenRevisionId} = ${id}
    `,
  }),
  deleteReferences: SqlSchema.void({
    Request: QuestionRevisionId,
    execute: id => sql`
      DELETE FROM ${questionReferences} WHERE ${questionReferences.writtenRevisionId} = ${id}
    `,
  }),
  addReference: SqlSchema.void({
    Request: QuestionRevisionId,
    execute: id => sql`
      INSERT INTO ${questionReferences} (${Table.names(
        questionReferences.writtenRevisionId,
        questionReferences.position,
        questionReferences.documentId,
        questionReferences.kind,
      )})
      SELECT ${id}, 99, ${questionReferences.documentId}, 'aid'
      FROM ${questionReferences}
      WHERE ${questionReferences.writtenRevisionId} = ${id}
      LIMIT 1
    `,
  }),
  rewriteSections: SqlSchema.void({
    Request: DocumentEditionId,
    execute: id => sql`
      UPDATE ${documentSectionContents}
      SET ${Table.names(documentSectionContents.title)} = 'rewritten'
      WHERE ${documentSectionContents.editionId} = ${id}
    `,
  }),
  deleteSections: SqlSchema.void({
    Request: DocumentEditionId,
    execute: id => sql`
      DELETE FROM ${documentSectionContents}
      WHERE ${documentSectionContents.editionId} = ${id}
    `,
  }),
  addSection: SqlSchema.void({
    Request: DocumentEditionId,
    execute: id => sql`
      INSERT INTO ${documentSectionContents} (${Table.names(
        documentSectionContents.editionId,
        documentSectionContents.address,
        documentSectionContents.position,
      )})
      VALUES (${id}, 'art:99', 99)
    `,
  }),
  addRelocation: SqlSchema.void({
    Request: Schema.Struct({ editionId: DocumentEditionId, from: Schema.String }),
    execute: ({ editionId, from }) => sql`
      INSERT INTO ${sectionRelocations} (${Table.names(
        sectionRelocations.editionId,
        sectionRelocations.fromEditionId,
        sectionRelocations.fromAddress,
        sectionRelocations.toAddress,
        sectionRelocations.reason,
      )})
      VALUES (${editionId}, ${editionId}, ${from}, 'art:1', 'moved')
    `,
  }),
  rewriteRelocations: SqlSchema.void({
    Request: DocumentEditionId,
    execute: id => sql`
      UPDATE ${sectionRelocations} SET ${Table.names(sectionRelocations.reason)} = 'rewritten'
      WHERE ${sectionRelocations.editionId} = ${id}
    `,
  }),
  deleteRelocations: SqlSchema.void({
    Request: DocumentEditionId,
    execute: id => sql`
      DELETE FROM ${sectionRelocations} WHERE ${sectionRelocations.editionId} = ${id}
    `,
  }),
  addCoverage: SqlSchema.void({
    Request: Schema.Struct({
      userId: UserId,
      pathId: QualificationPathId,
      questionId: WrittenQuestionId,
      revisionId: QuestionRevisionId,
    }),
    execute: ({ userId, pathId, questionId, revisionId }) => sql`
      INSERT INTO ${writtenQuestionCoverage}
        (${Table.names(
          writtenQuestionCoverage.userId,
          writtenQuestionCoverage.qualificationPathId,
          writtenQuestionCoverage.questionId,
          writtenQuestionCoverage.questionRevisionId,
          writtenQuestionCoverage.roundNumber,
        )})
      VALUES (${userId}, ${pathId}, ${questionId}, ${revisionId}, 1)
    `,
  }),
  findCoverage: SqlSchema.findAll({
    Request: Schema.Struct({
      userId: UserId,
      pathId: QualificationPathId,
      questionId: WrittenQuestionId,
    }),
    Result: coverage.Result,
    execute: ({ userId, pathId, questionId }) => sql`
      SELECT ${coverage.columns}
      FROM ${writtenQuestionCoverage}
      WHERE ${writtenQuestionCoverage.userId} = ${userId}
        AND ${writtenQuestionCoverage.qualificationPathId} = ${pathId}
        AND ${writtenQuestionCoverage.questionId} = ${questionId}
    `,
  }),
  addRecalledSet: SqlSchema.findOne({
    Request: Schema.Struct({
      pathId: QualificationPathId,
      examSessionId: ExamSessionId,
      districtChamberId: DistrictChamberId,
      examPart: Schema.optional(Schema.Literals(['written', 'oral'])),
    }),
    Result: recalledSet.Result,
    execute: ({ pathId, examSessionId, districtChamberId, examPart = 'oral' }) => sql`
      INSERT INTO ${recalledQuestionSets} (${Table.names(
        recalledQuestionSets.qualificationPathId,
        recalledQuestionSets.examSessionId,
        recalledQuestionSets.districtChamberId,
        recalledQuestionSets.examPart,
        recalledQuestionSets.submissionId,
      )})
      VALUES (${pathId}, ${examSessionId}, ${districtChamberId}, ${examPart}, uuidv7())
      RETURNING ${recalledSet.columns}
    `,
  }),
  deleteRecalledSets: SqlSchema.void({
    Request: Schema.Array(RecalledQuestionSetId),
    execute: ids => sql`
      DELETE FROM ${recalledQuestionSets} WHERE ${recalledQuestionSets.id} = ANY(${ids}::uuid[])
    `,
  }),
})

export const contentRuleStatements = Effect.map(SqlClient.SqlClient, makeStatements)

export const addStudyEvidence = Effect.fnUntraced(function* (
  questionId: string,
  count: number,
  kind: 'oral' | 'written',
) {
  const sql = yield* SqlClient.SqlClient
  yield* sql`
    WITH batch AS (
      INSERT INTO candidate_batches (origin, label) VALUES ('manual', 'Study evidence') RETURNING id
    ), candidate AS (
      INSERT INTO question_candidates (batch_id, origin, kind, question, metadata, status)
      SELECT id, 'manual', ${kind}, 'Question?', jsonb_build_object('statistics',
        jsonb_build_object('independentReports', ${count}::integer)), 'duplicate'
      FROM batch RETURNING id
    )
    INSERT INTO candidate_links (candidate_id, target_type, target_id)
    SELECT id, 'question', ${questionId} FROM candidate
  `
})

export const groupOralQuestion = Effect.fnUntraced(function* (questionId: string) {
  const sql = yield* SqlClient.SqlClient

  const [group] = yield* sql<{ id: string }>`
    WITH child AS (
      INSERT INTO oral_subcategories (category_id, name, position)
      SELECT category_id, 'Foundations', 1 FROM oral_questions WHERE id = ${questionId}
      RETURNING id
    )
    UPDATE oral_questions SET subcategory_id = child.id FROM child
    WHERE oral_questions.id = ${questionId} RETURNING child.id
  `

  return group!.id
})

export const ungroupOralQuestion = Effect.fnUntraced(function* (questionId: string) {
  const sql = yield* SqlClient.SqlClient
  yield* sql`UPDATE oral_questions SET subcategory_id = NULL WHERE id = ${questionId}`
})

export const addRegionalEvidence = Effect.fnUntraced(function* (
  questionId: string,
  recalledSetId: RecalledQuestionSetId,
  officialChamber: DistrictChamberId,
) {
  const sql = yield* SqlClient.SqlClient
  yield* sql`
    INSERT INTO oral_question_regional_links (question_id, district_chamber_id, source_kind, recalled_question_set_id)
    SELECT ${questionId}::uuid, district_chamber_id, 'recollection', id
    FROM recalled_question_sets
    WHERE id = ${recalledSetId}
    UNION ALL
    SELECT ${questionId}::uuid, ${officialChamber}::uuid, 'official', NULL
  `
})
