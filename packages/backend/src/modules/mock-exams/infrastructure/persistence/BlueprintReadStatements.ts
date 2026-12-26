import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import {
  ExamBlueprintId,
  ExamBlueprintVersion,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Array as Arr, Effect, Option, Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  pathQuestions,
  questionAnswers,
  questionRevisions,
  writtenQuestions,
} from '~backend/database/tables/learning-content.js'
import {
  examBlueprintPaths,
  examBlueprintSectionDocuments,
  examBlueprintSections,
  examBlueprintVersions,
} from '~backend/database/tables/mock-exams.js'
import { pathDocuments, referenceDocuments } from '~backend/database/tables/sources.js'
import * as Table from '~backend/runtime/database/Table.js'

import type { ExamBlueprint } from '../../domain/ExamBlueprint.js'

const assignments = examBlueprintPaths.as('p')

const versions = examBlueprintVersions.as('v')

const sections = examBlueprintSections.as('s')

const sectionDocuments = examBlueprintSectionDocuments.as('sd')

const documents = referenceDocuments.as('d')

const paths = pathQuestions.as('pq')

const questions = writtenQuestions.as('w')

const revisions = questionRevisions.as('r')

const blueprintVersion = Table.select({
  id: versions.blueprintId,
  ...versions.pick('version', 'durationMinutes', 'passThreshold'),
})

const sectionDocument = Table.select({
  ...sections.pick('position', 'name', 'questionCount'),
  documentId: Table.nullable(documents.id),
  documentTitle: Table.nullable(documents.title),
})

const assignedPath = Table.select(examBlueprintPaths.pick('qualificationPathId'))

const pathDocument = Table.select(pathDocuments.pick('documentId'))

const eligibleQuestion = Table.select({
  section: sectionDocuments.sectionPosition,
  questionId: questions.id,
  questionRevisionId: questions.currentRevisionId,
})

const candidate = Table.select({
  section: sectionDocuments.sectionPosition,
  questionId: questions.id,
  questionRevisionId: revisions.id,
})

const sectionAvailability = Table.select({
  ...sections.pick('position'),
  availableQuestionCount: Table.expression(QuestionCount)`COUNT(e.question_id)::integer`,
})

const candidateAnswer = Table.select({
  ...questionAnswers.pick('questionRevisionId'),
  answerId: questionAnswers.id,
})

const PathBlueprintRequest = Schema.Struct({
  pathId: QualificationPathId,
  blueprintId: ExamBlueprintId,
  version: ExamBlueprintVersion,
})

export const makeBlueprintReadStatements = (sql: SqlClient.SqlClient) => {
  const eligibleQuestions = ({
    pathId,
    blueprintId,
    version,
  }: typeof PathBlueprintRequest.Encoded) => sql`
    SELECT DISTINCT ${eligibleQuestion.columns}
    FROM ${sectionDocuments}
    JOIN ${paths} ON ${paths.qualificationPathId} = ${pathId}
      AND ${paths.documentId} = ${sectionDocuments.documentId}
    JOIN ${questions} ON ${questions.id} = ${paths.questionId}
    JOIN ${revisions} ON ${revisions.id} = ${questions.currentRevisionId}
      AND ${revisions.publishedAt} IS NOT NULL
      AND ${revisions.withdrawnAt} IS NULL
    WHERE ${sectionDocuments.blueprintId} = ${blueprintId}
      AND ${sectionDocuments.version} = ${version}
  `

  return {
    findPathVersion: SqlSchema.findOneOption({
      Request: QualificationPathId,
      Result: blueprintVersion.Result,
      execute: pathId => sql`
        SELECT ${blueprintVersion.columns}
        FROM ${assignments}
        JOIN ${versions} ON ${versions.blueprintId} = ${assignments.blueprintId}
        WHERE ${assignments.qualificationPathId} = ${pathId}
        ORDER BY ${versions.version} DESC
        LIMIT 1
      `,
    }),
    findLatestVersion: SqlSchema.findOneOption({
      Request: ExamBlueprintId,
      Result: blueprintVersion.Result,
      execute: blueprintId => sql`
        SELECT ${blueprintVersion.columns}
        FROM ${versions}
        WHERE ${versions.blueprintId} = ${blueprintId}
        ORDER BY ${versions.version} DESC
        LIMIT 1
      `,
    }),
    findSectionDocuments: SqlSchema.findAll({
      Request: Schema.Struct({ blueprintId: ExamBlueprintId, version: ExamBlueprintVersion }),
      Result: sectionDocument.Result,
      execute: ({ blueprintId, version }) => sql`
        SELECT ${sectionDocument.columns}
        FROM ${sections}
        LEFT JOIN ${sectionDocuments} ON ${sectionDocuments.blueprintId} = ${sections.blueprintId}
          AND ${sectionDocuments.version} = ${sections.version}
          AND ${sectionDocuments.sectionPosition} = ${sections.position}
        LEFT JOIN ${documents} ON ${documents.id} = ${sectionDocuments.documentId}
        WHERE ${sections.blueprintId} = ${blueprintId}
          AND ${sections.version} = ${version}
        ORDER BY ${sections.position}, ${documents.title}, ${documents.id}
      `,
    }),
    findAssignedPaths: SqlSchema.findAll({
      Request: ExamBlueprintId,
      Result: assignedPath.Result,
      execute: blueprintId => sql`
        SELECT ${assignedPath.columns}
        FROM ${examBlueprintPaths}
        WHERE ${examBlueprintPaths.blueprintId} = ${blueprintId}
        ORDER BY ${examBlueprintPaths.qualificationPathId}
      `,
    }),
    findPathDocuments: SqlSchema.findAll({
      Request: QualificationPathId,
      Result: pathDocument.Result,
      execute: pathId => sql`
        SELECT ${pathDocument.columns}
        FROM ${pathDocuments}
        WHERE ${pathDocuments.qualificationPathId} = ${pathId}
        ORDER BY ${pathDocuments.position}
      `,
    }),
    findSectionAvailability: SqlSchema.findAll({
      Request: PathBlueprintRequest,
      Result: sectionAvailability.Result,
      execute: request => sql`
        WITH eligible AS (${eligibleQuestions(request)})
        SELECT ${sectionAvailability.columns}
        FROM ${sections}
        LEFT JOIN eligible e ON e.section = ${sections.position}
        WHERE ${sections.blueprintId} = ${request.blueprintId}
          AND ${sections.version} = ${request.version}
        GROUP BY ${sections.position}
        ORDER BY ${sections.position}
      `,
    }),
    findSectionCandidates: SqlSchema.findAll({
      Request: PathBlueprintRequest,
      Result: candidate.Result,
      execute: request => sql`
        WITH eligible AS (${eligibleQuestions(request)})
        SELECT section, question_id, question_revision_id
        FROM eligible
        ORDER BY section, question_id
      `,
    }),
    findCandidateAnswers: SqlSchema.findAll({
      Request: Schema.Array(QuestionRevisionId),
      Result: candidateAnswer.Result,
      execute: revisionIds => sql`
        SELECT ${candidateAnswer.columns}
        FROM ${questionAnswers}
        WHERE ${questionAnswers.questionRevisionId} IN ${sql.in(revisionIds)}
        ORDER BY ${questionAnswers.questionRevisionId}, ${questionAnswers.createdAt}, ${questionAnswers.id}
      `,
    }),
  }
}

export type BlueprintReadStatements = ReturnType<typeof makeBlueprintReadStatements>

type VersionRecord = Effect.Success<ReturnType<BlueprintReadStatements['findLatestVersion']>>

export const readBlueprint = Effect.fnUntraced(function* (
  statements: BlueprintReadStatements,
  version: VersionRecord,
) {
  if (Option.isNone(version)) {
    return Option.none<ExamBlueprint>()
  }

  const found = version.value

  const rows = yield* statements.findSectionDocuments({
    blueprintId: found.id,
    version: found.version,
  })

  const sections = Arr.isReadonlyArrayNonEmpty(rows)
    ? Arr.groupWith(rows, (left, right) => left.position === right.position).map(section => ({
        position: section[0].position,
        name: section[0].name,
        questionCount: section[0].questionCount,
        documents: section.flatMap(row =>
          row.documentId === null || row.documentTitle === null
            ? []
            : [{ id: row.documentId, title: row.documentTitle }],
        ),
      }))
    : []

  return Option.some<ExamBlueprint>({ ...found, sections })
})
