import { OralKnowledgeCheckRevisionId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { AnyRichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  oralKnowledgeCheckRevisions,
  oralRevisions,
  pathOralQuestions,
  pathQuestions,
  questionRevisions,
} from '~backend/database/tables/learning-content.js'
import * as Table from '~backend/runtime/database/Table.js'

const writtenRevisions = questionRevisions.as('r')

const oralQuestionRevisions = oralRevisions.as('r')

const checkRevisions = oralKnowledgeCheckRevisions.as('r')

const writtenAssignments = pathQuestions.as('pq')

const oralAssignments = pathOralQuestions.as('pq')

const writtenText = Table.select({
  revisionId: questionRevisions.id,
  text: questionRevisions.body,
})

const checkText = Table.select({
  revisionId: oralKnowledgeCheckRevisions.id,
  text: oralKnowledgeCheckRevisions.prompt,
})

const oralBody = Table.select({ revisionId: oralRevisions.id, body: oralRevisions.body })

const OralBodyRecord = Schema.Struct({ ...oralBody.Result.fields, body: AnyRichContent })

const existingRow = Schema.Struct({})

export const makeQuestionRevisionReadStatements = (sql: SqlClient.SqlClient) => ({
  findWrittenOnPath: SqlSchema.findOneOption({
    Request: Schema.Struct({ revisionId: QuestionRevisionId, pathId: QualificationPathId }),
    Result: existingRow,
    execute: ({ revisionId, pathId }) => sql`
      SELECT 1
      FROM ${writtenRevisions}
      JOIN ${writtenAssignments} ON ${writtenAssignments.questionId} = ${writtenRevisions.questionId}
      WHERE ${writtenRevisions.id} = ${revisionId}
        AND ${writtenAssignments.qualificationPathId} = ${pathId}
        AND ${writtenRevisions.publishedAt} IS NOT NULL
      LIMIT 1
    `,
  }),
  findOralOnPath: SqlSchema.findOneOption({
    Request: Schema.Struct({ revisionId: OralRevisionId, pathId: QualificationPathId }),
    Result: existingRow,
    execute: ({ revisionId, pathId }) => sql`
      SELECT 1
      FROM ${oralQuestionRevisions}
      JOIN ${oralAssignments} ON ${oralAssignments.questionId} = ${oralQuestionRevisions.questionId}
      WHERE ${oralQuestionRevisions.id} = ${revisionId}
        AND ${oralAssignments.qualificationPathId} = ${pathId}
        AND ${oralQuestionRevisions.publishedAt} IS NOT NULL
      LIMIT 1
    `,
  }),
  findCheckOnPath: SqlSchema.findOneOption({
    Request: Schema.Struct({
      revisionId: OralKnowledgeCheckRevisionId,
      pathId: QualificationPathId,
    }),
    Result: existingRow,
    execute: ({ revisionId, pathId }) => sql`
      SELECT 1
      FROM ${checkRevisions}
      JOIN ${oralAssignments} ON ${oralAssignments.questionId} = ${checkRevisions.questionId}
      WHERE ${checkRevisions.id} = ${revisionId}
        AND ${oralAssignments.qualificationPathId} = ${pathId}
        AND ${checkRevisions.publishedAt} IS NOT NULL
      LIMIT 1
    `,
  }),
  findWrittenTexts: SqlSchema.findAll({
    Request: Schema.Array(QuestionRevisionId),
    Result: writtenText.Result,
    execute: ids => sql`
      SELECT ${writtenText.columns}
      FROM ${questionRevisions}
      WHERE ${questionRevisions.id} IN ${sql.in(ids)}
    `,
  }),
  findCheckTexts: SqlSchema.findAll({
    Request: Schema.Array(OralKnowledgeCheckRevisionId),
    Result: checkText.Result,
    execute: ids => sql`
      SELECT ${checkText.columns}
      FROM ${oralKnowledgeCheckRevisions}
      WHERE ${oralKnowledgeCheckRevisions.id} IN ${sql.in(ids)}
    `,
  }),
  findOralBodies: SqlSchema.findAll({
    Request: Schema.Array(OralRevisionId),
    Result: OralBodyRecord,
    execute: ids => sql`
      SELECT ${oralBody.columns}
      FROM ${oralRevisions}
      WHERE ${oralRevisions.id} IN ${sql.in(ids)}
    `,
  }),
})
