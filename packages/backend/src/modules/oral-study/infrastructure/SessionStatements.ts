import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  officialRegionalSource,
  recollectionRegionalSource,
  type RegionalSourceKind,
} from '@inzpro/domain/modules/learning-content/regional-question-link'
import { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import { SessionQuestionPosition } from '@inzpro/domain/modules/learning/study-session'
import {
  OralSelfAssessment,
  OralStudySessionId,
} from '@inzpro/domain/modules/oral-study/oral-study-session'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Option, Schema } from 'effect'
import { type SqlClient, SqlSchema, type Statement } from 'effect/sql'
import { cursorQuery } from '~backend/database/CursorPagination.js'
import * as Table from '~backend/database/Table.js'
import {
  oralQuestionCategories,
  oralQuestionRegionalLinks,
  oralQuestions,
  oralRevisions,
} from '~backend/database/tables/learning-content.js'
import {
  oralFavoriteQuestions,
  oralQuestionNotes,
  oralStudySelfAssessments,
  oralStudySessionQuestions,
  oralStudySessions,
} from '~backend/database/tables/oral-study.js'
import {
  OralSessionResultCounts,
  OralStudySession,
} from '~backend/modules/oral-study/domain/OralStudySessionModel.js'

const sessions = oralStudySessions.as('s')

const sessionQuestions = oralStudySessionQuestions.as('sq')

const selfAssessments = oralStudySelfAssessments.as('a')

const categories = oralQuestionCategories.as('c')

const questions = oralQuestions.as('q')

const revisions = oralRevisions.as('r')

const currentRevisions = oralRevisions.as('cr')

const noteRevisions = oralRevisions.as('nr')

const notes = oralQuestionNotes.as('n')

const favorites = oralFavoriteQuestions.as('f')

const regionalLinks = oralQuestionRegionalLinks.as('l')

const answeredCount = Table.expression(QuestionCount)`
  SELECT COUNT(*)::integer
  FROM ${selfAssessments}
  WHERE ${selfAssessments.studySessionId} = ${sessions.id}
`

const skippedCount = Table.expression(QuestionCount)`
  SELECT COUNT(*)::integer
  FROM ${sessionQuestions}
  JOIN ${revisions} ON ${revisions.id} = ${sessionQuestions.oralRevisionId}
  WHERE ${sessionQuestions.studySessionId} = ${sessions.id}
    AND ${revisions.withdrawnAt} < COALESCE(${sessions.endedAt}, 'infinity')
    AND NOT EXISTS (
      SELECT 1
      FROM ${selfAssessments}
      WHERE ${selfAssessments.studySessionId} = ${sessionQuestions.studySessionId}
        AND ${selfAssessments.position} = ${sessionQuestions.position}
    )
`

const sessionCategory = Table.select({ categoryName: categories.name })

const latestSession = Table.select({
  ...sessions.pick('id', 'kind', 'categoryId'),
  categoryName: categories.name,
  goalVersion: sessions.userExamGoalVersion,
  ...sessions.pick('questionCount', 'currentPosition'),
  answeredCount,
  skippedCount,
  ...sessions.pick('createdAt', 'endedAt'),
})

const returnedSession = Table.select({
  ...oralStudySessions.pick('id', 'kind', 'categoryId'),
  goalVersion: oralStudySessions.userExamGoalVersion,
  ...oralStudySessions.pick('questionCount', 'currentPosition', 'createdAt', 'endedAt'),
})

const presentedQuestion = Table.select({
  sessionId: sessions.id,
  ...sessionQuestions.pick('position', 'questionId', 'oralRevisionId'),
  ...revisions.pick('body', 'answer'),
  isWithdrawn: Table.expression(Schema.Boolean)`${revisions.withdrawnAt} IS NOT NULL`,
  ...selfAssessments.pick('selfAssessment'),
  assessedAt: selfAssessments.createdAt,
})

const presentedNote = Table.select({
  noteText: notes.body,
  noteUpdatedAt: notes.updatedAt,
  noteRefersToEarlierWording: Table.expression(Schema.NullOr(Schema.Boolean))`CASE
    WHEN ${notes.userId} IS NOT NULL
    THEN COALESCE(${noteRevisions.substantiveRevisionId} <> ${currentRevisions.substantiveRevisionId}, false)
  END`,
})

export const SessionQuestionRow = Schema.Struct({
  sessionId: OralStudySessionId,
  position: SessionQuestionPosition,
  questionId: OralQuestionId,
  oralRevisionId: OralRevisionId,
  body: RichContent,
  answer: RichContent,
  isFavorite: Schema.Boolean,
  noteText: Schema.NullOr(QuestionNoteText),
  noteUpdatedAt: Schema.NullOr(DateTimeUtc),
  noteRefersToEarlierWording: Schema.NullOr(Schema.Boolean),
  isWithdrawn: Schema.Boolean,
  selfAssessment: Schema.NullOr(OralSelfAssessment),
  assessedAt: Schema.NullOr(DateTimeUtc),
  hasRecollectionLink: Schema.Boolean,
  hasOfficialLink: Schema.Boolean,
})

const openPosition = Table.select(sessionQuestions.pick('position'))

const resultCounts = Table.select({
  hard: Table.expression(
    QuestionCount,
  )`COUNT(*) FILTER (WHERE ${oralStudySelfAssessments.selfAssessment} = 'hard')::integer`,
  medium: Table.expression(
    QuestionCount,
  )`COUNT(*) FILTER (WHERE ${oralStudySelfAssessments.selfAssessment} = 'medium')::integer`,
  easy: Table.expression(
    QuestionCount,
  )`COUNT(*) FILTER (WHERE ${oralStudySelfAssessments.selfAssessment} = 'easy')::integer`,
})

export const SessionQuestionResultRow = Schema.Struct({
  position: SessionQuestionPosition,
  selfAssessment: Schema.OptionFromNullOr(OralSelfAssessment),
  isWithdrawn: Schema.Boolean,
})

const sessionQuestionResult = Table.select({
  ...sessionQuestions.pick('position'),
  ...selfAssessments.pick('selfAssessment'),
  isWithdrawn: Table.expression(
    Schema.Boolean,
  )`COALESCE(${revisions.withdrawnAt} < ${sessions.endedAt}, false)`,
})

const storedSelfAssessment = Table.select({
  value: oralStudySelfAssessments.selfAssessment,
  assessedAt: oralStudySelfAssessments.createdAt,
})

const PathSessions = Schema.Struct({ userId: UserId, pathId: QualificationPathId })

const PathSession = Schema.Struct({ ...PathSessions.fields, sessionId: OralStudySessionId })

const CategorySessions = Schema.Struct({
  ...PathSessions.fields,
  categoryId: Schema.Option(OralQuestionCategoryId),
})

export const makeSessionStatements = (sql: SqlClient.SqlClient) => {
  const selectLatestSession = (
    { userId, pathId }: typeof PathSessions.Encoded,
    conditions: ReadonlyArray<Statement.Fragment>,
  ) => sql`
    SELECT ${latestSession.columns}
    FROM ${sessions}
    LEFT JOIN ${categories} ON ${categories.id} = ${sessions.categoryId}
    WHERE ${sql.and([
      sql`${sessions.userId} = ${userId}`,
      sql`${sessions.qualificationPathId} = ${pathId}`,
      ...conditions,
    ])}
    ORDER BY ${sessions.lastActivityAt} DESC, ${sessions.id} DESC
    LIMIT 1
  `

  const selectUpdatedSession = (update: Statement.Fragment) => sql`
    WITH s AS (
      ${update}
      RETURNING ${returnedSession.columns}
    )
    SELECT s.*, ${sessionCategory.columns}, ${answeredCount} AS answered_count, ${skippedCount} AS skipped_count
    FROM s
    LEFT JOIN ${categories} ON ${categories.id} = s.category_id
  `

  const inCategory = (categoryId: Option.Option<string>) =>
    Option.match(categoryId, {
      onNone: () => sql`${sessions.categoryId} IS NULL`,
      onSome: id => sql`${sessions.categoryId} = ${id}`,
    })

  const myChamberLink = (
    districtChamberId: Option.Option<string>,
    sourceKind: RegionalSourceKind,
  ) =>
    Option.match(districtChamberId, {
      onNone: () => sql`FALSE`,
      onSome: id => sql`
        EXISTS (
          SELECT 1
          FROM ${regionalLinks}
          WHERE ${regionalLinks.questionId} = ${sessionQuestions.questionId}
            AND ${regionalLinks.districtChamberId} = ${id}
            AND ${regionalLinks.sourceKind} = ${sourceKind}
        )
      `,
    })

  return {
    paginateResults: cursorQuery(sql, {
      Request: PathSession,
      Result: SessionQuestionResultRow,
      key: Schema.Struct({ position: SessionQuestionPosition }),
      order: [['position', sessionQuestions.position, 'asc']],
      rows: ({ userId, pathId, sessionId }, window) => sql`
        SELECT ${sessionQuestionResult.columns}
        FROM ${sessions}
        JOIN ${sessionQuestions} ON ${sessionQuestions.studySessionId} = ${sessions.id}
        JOIN ${revisions} ON ${revisions.id} = ${sessionQuestions.oralRevisionId}
        LEFT JOIN ${selfAssessments} ON ${selfAssessments.studySessionId} = ${sessionQuestions.studySessionId}
          AND ${selfAssessments.position} = ${sessionQuestions.position}
        WHERE ${sessions.id} = ${sessionId}
          AND ${sessions.userId} = ${userId}
          AND ${sessions.qualificationPathId} = ${pathId}
          AND ${window.after}
        ORDER BY ${window.orderBy}
        LIMIT ${window.limit}
      `,
    }),
    findUnfinishedFavorites: SqlSchema.findOneOption({
      Request: CategorySessions,
      Result: OralStudySession,
      execute: ({ categoryId, ...path }) =>
        selectLatestSession(path, [
          sql`${sessions.kind} = 'favourites'`,
          sql`${sessions.endedAt} IS NULL`,
          inCategory(categoryId),
        ]),
    }),
    findUnfinishedReview: SqlSchema.findOneOption({
      Request: CategorySessions,
      Result: OralStudySession,
      execute: ({ categoryId, ...path }) =>
        selectLatestSession(path, [
          sql`${sessions.kind} = 'review'`,
          sql`${sessions.endedAt} IS NULL`,
          inCategory(categoryId),
        ]),
    }),
    findUnfinished: SqlSchema.findOneOption({
      Request: Schema.Struct({ ...PathSessions.fields, categoryId: OralQuestionCategoryId }),
      Result: OralStudySession,
      execute: ({ categoryId, ...path }) =>
        selectLatestSession(path, [
          sql`${sessions.kind} = 'study'`,
          sql`${sessions.categoryId} = ${categoryId}`,
          sql`${sessions.endedAt} IS NULL`,
        ]),
    }),
    findLatest: SqlSchema.findOneOption({
      Request: CategorySessions,
      Result: OralStudySession,
      execute: ({ categoryId, ...path }) =>
        selectLatestSession(path, [
          sql`${sessions.kind} = 'study'`,
          ...Option.match(categoryId, {
            onNone: () => [],
            onSome: id => [sql`${sessions.categoryId} = ${id}`],
          }),
        ]),
    }),
    findLatestUnfinished: SqlSchema.findOneOption({
      Request: PathSessions,
      Result: OralStudySession,
      execute: path =>
        selectLatestSession(path, [
          sql`${sessions.kind} = 'study'`,
          sql`${sessions.endedAt} IS NULL`,
        ]),
    }),
    findSession: SqlSchema.findOneOption({
      Request: PathSession,
      Result: OralStudySession,
      execute: ({ sessionId, ...path }) =>
        selectLatestSession(path, [sql`${sessions.id} = ${sessionId}`]),
    }),
    findQuestion: SqlSchema.findOneOption({
      Request: Schema.Struct({
        ...PathSession.fields,
        position: SessionQuestionPosition,
        districtChamberId: Schema.Option(DistrictChamberId),
      }),
      Result: SessionQuestionRow,
      execute: ({ userId, pathId, sessionId, position, districtChamberId }) => sql`
        SELECT ${presentedQuestion.columns},
          ${myChamberLink(districtChamberId, recollectionRegionalSource)} AS has_recollection_link,
          ${myChamberLink(districtChamberId, officialRegionalSource)} AS has_official_link,
          EXISTS (
            SELECT 1
            FROM ${favorites}
            WHERE ${favorites.userId} = ${userId}
              AND ${favorites.questionId} = ${sessionQuestions.questionId}
          ) AS is_favorite,
          ${presentedNote.columns}
        FROM ${sessions}
        JOIN ${sessionQuestions} ON ${sessionQuestions.studySessionId} = ${sessions.id}
        JOIN ${revisions} ON ${revisions.id} = ${sessionQuestions.oralRevisionId}
        LEFT JOIN ${selfAssessments} ON ${selfAssessments.studySessionId} = ${sessionQuestions.studySessionId}
          AND ${selfAssessments.position} = ${sessionQuestions.position}
        LEFT JOIN ${notes} ON ${notes.userId} = ${userId}
          AND ${notes.questionId} = ${sessionQuestions.questionId}
        LEFT JOIN ${noteRevisions} ON ${noteRevisions.id} = ${notes.oralRevisionId}
        LEFT JOIN ${questions} ON ${questions.id} = ${sessionQuestions.questionId}
        LEFT JOIN ${currentRevisions} ON ${currentRevisions.id} = ${questions.currentRevisionId}
        WHERE ${sessions.id} = ${sessionId}
          AND ${sessions.userId} = ${userId}
          AND ${sessions.qualificationPathId} = ${pathId}
          AND ${sessionQuestions.position} = ${position}
        LIMIT 1
      `,
    }),
    findNextOpenPosition: SqlSchema.findOneOption({
      Request: Schema.Struct({ sessionId: OralStudySessionId, position: SessionQuestionPosition }),
      Result: openPosition.Result,
      execute: ({ sessionId, position }) => sql`
        SELECT ${openPosition.columns}
        FROM ${sessionQuestions}
        JOIN ${revisions} ON ${revisions.id} = ${sessionQuestions.oralRevisionId}
        LEFT JOIN ${selfAssessments} ON ${selfAssessments.studySessionId} = ${sessionQuestions.studySessionId}
          AND ${selfAssessments.position} = ${sessionQuestions.position}
        WHERE ${sessionQuestions.studySessionId} = ${sessionId}
          AND ${selfAssessments.position} IS NULL
          AND ${revisions.withdrawnAt} IS NULL
        ORDER BY ${sessionQuestions.position} <= ${position}, ${sessionQuestions.position}
        LIMIT 1
      `,
    }),
    findResultCounts: SqlSchema.findOne({
      Request: OralStudySessionId,
      Result: OralSessionResultCounts,
      execute: sessionId => sql`
        SELECT ${resultCounts.columns}
        FROM ${oralStudySelfAssessments}
        WHERE ${oralStudySelfAssessments.studySessionId} = ${sessionId}
      `,
    }),
    createSession: SqlSchema.findOne({
      Request: oralStudySessions.insertSchema(
        'userId',
        'qualificationPathId',
        'kind',
        'categoryId',
        'userExamGoalVersion',
        'questionCount',
      ),
      Result: OralStudySession,
      execute: values =>
        selectUpdatedSession(sql`INSERT INTO ${oralStudySessions} ${sql.insert(values)}`),
    }),
    addQuestions: SqlSchema.void({
      Request: Schema.NonEmptyArray(
        oralStudySessionQuestions.insertSchema(
          'studySessionId',
          'position',
          'questionId',
          'oralRevisionId',
        ),
      ),
      execute: rows => sql`INSERT INTO ${oralStudySessionQuestions} ${sql.insert(rows)}`,
    }),
    addSelfAssessment: SqlSchema.findOne({
      Request: oralStudySelfAssessments.insertSchema(
        'studySessionId',
        'position',
        'oralRevisionId',
        'selfAssessment',
        'earnedXp',
      ),
      Result: storedSelfAssessment.Result,
      execute: values => sql`
        INSERT INTO ${oralStudySelfAssessments} ${sql.insert(values)}
        RETURNING ${storedSelfAssessment.columns}
      `,
    }),
    storeSelfAssessmentXp: SqlSchema.void({
      Request: oralStudySelfAssessments.insertSchema('studySessionId', 'position', 'earnedXp'),
      execute: ({ studySessionId, position, earnedXp }) => sql`
        UPDATE ${oralStudySelfAssessments}
        SET ${Table.names(oralStudySelfAssessments.earnedXp)} = ${earnedXp}
        WHERE ${oralStudySelfAssessments.studySessionId} = ${studySessionId}
          AND ${oralStudySelfAssessments.position} = ${position}
      `,
    }),
    moveSession: SqlSchema.findOne({
      Request: Schema.Struct({
        sessionId: OralStudySessionId,
        currentPosition: SessionQuestionPosition,
      }),
      Result: OralStudySession,
      execute: ({ sessionId, currentPosition }) =>
        selectUpdatedSession(sql`
          UPDATE ${oralStudySessions}
          SET ${Table.names(oralStudySessions.currentPosition)} = ${currentPosition},
            ${Table.names(oralStudySessions.lastActivityAt)} = now()
          WHERE ${oralStudySessions.id} = ${sessionId}
        `),
    }),
    endSession: SqlSchema.findOne({
      Request: OralStudySessionId,
      Result: OralStudySession,
      execute: sessionId =>
        selectUpdatedSession(sql`
          UPDATE ${oralStudySessions}
          SET ${Table.names(oralStudySessions.endedAt)} = now()
          WHERE ${oralStudySessions.id} = ${sessionId}
            AND ${oralStudySessions.endedAt} IS NULL
        `),
    }),
    deletePathSessions: SqlSchema.void({
      Request: PathSessions,
      execute: ({ userId, pathId }) => sql`
        DELETE FROM ${oralStudySessions}
        WHERE ${oralStudySessions.userId} = ${userId}
          AND ${oralStudySessions.qualificationPathId} = ${pathId}
      `,
    }),
  }
}
