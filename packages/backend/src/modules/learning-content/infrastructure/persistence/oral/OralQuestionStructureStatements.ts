import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import {
  OralCategoryPosition,
  OralQuestionId,
  OralRegionalLinkId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import {
  OralQuestionCategoryId,
  OralSubcategoryId,
} from '@inzpro/domain/modules/learning-content/oral-question-category'
import { RegionalSourceKind } from '@inzpro/domain/modules/learning-content/regional-question-link'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { RecalledQuestionSetId } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  oralQuestionCategories,
  oralSubcategories,
  oralQuestionRegionalLinks,
  oralQuestionStructureChanges,
  oralQuestions,
  pathOralCategories,
  pathOralQuestions,
} from '~backend/database/tables/learning-content.js'
import {
  districtChambers,
  examSessions,
  qualificationPaths,
} from '~backend/database/tables/qualifications.js'
import { recalledQuestionSets } from '~backend/database/tables/submissions.js'
import * as Table from '~backend/runtime/database/Table.js'

const questions = oralQuestions.as('q')

const categories = oralQuestionCategories.as('c')

const chambers = districtChambers.as('c')

const links = oralQuestionRegionalLinks.as('l')

const recalledSets = recalledQuestionSets.as('s')

const lockedCategory = Table.select({ id: categories.id })

const category = Table.select(oralQuestionCategories.pick('id'))

const categoryPath = Table.select({ pathId: pathOralCategories.qualificationPathId })

const assignedPath = Table.select({ pathId: pathOralQuestions.qualificationPathId })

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

export const makeOralQuestionStructureStatements = (sql: SqlClient.SqlClient) => ({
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
  findChild: SqlSchema.findOneOption({
    Request: Schema.Struct({
      categoryId: OralQuestionCategoryId,
      subcategoryId: OralSubcategoryId,
    }),
    Result: Schema.Struct({}),
    execute: ({ categoryId, subcategoryId }) => sql`
      SELECT 1 FROM ${oralSubcategories}
      WHERE ${oralSubcategories.categoryId} = ${categoryId}
      AND ${oralSubcategories.id} = ${subcategoryId}`,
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
      examSessionId: Schema.OptionFromNullOr(ExamSessionId),
      recalledSetId: Schema.OptionFromNullOr(RecalledQuestionSetId),
      sourceKind: Schema.OptionFromNullOr(RegionalSourceKind),
    }),
    Result: RegionalLinkContext,
    execute: ({ questionId, districtChamberId, recalledSetId, examSessionId, sourceKind }) => sql`
      SELECT ${chambers.name} AS chamber_name,
        (
          ${recalledSetId}::uuid IS NULL
          OR EXISTS (
            SELECT 1
            FROM ${recalledSets}
            WHERE ${recalledSets.id} = ${recalledSetId}
              AND ${recalledSets.districtChamberId} = ${chambers.id}
              AND (${examSessionId}::uuid IS NULL OR ${recalledSets.examSessionId} = ${examSessionId})
              AND ${recalledSets.examPart} = 'oral'
          )
        ) AND (${examSessionId}::uuid IS NULL OR EXISTS (
          SELECT 1 FROM ${examSessions}
          WHERE ${examSessions.id} = ${examSessionId}
            AND ${examSessions.generalChamberId} = ${chambers.generalChamberId}
        )) AS valid_source,
        EXISTS (
          SELECT 1
          FROM ${links}
          WHERE ${links.questionId} = ${questionId}
            AND ${links.districtChamberId} = ${chambers.id}
            AND ${links.recalledQuestionSetId} IS NOT DISTINCT FROM ${recalledSetId}::uuid
            AND ${links.examSessionId} IS NOT DISTINCT FROM ${examSessionId}::uuid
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
      'examSessionId',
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
