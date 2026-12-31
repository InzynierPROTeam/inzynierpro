import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  officialRegionalSource,
  recollectionRegionalSource,
  type RegionalSourceKind,
} from '@inzpro/domain/modules/learning-content/regional-question-link'
import { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import { OralSelfAssessment } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Option, Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { confirmedExamReports } from '~backend/database/tables/editorial-work.js'
import { availableOralQuestions, oralRevisions } from '~backend/database/tables/learning-content.js'
import {
  oralFavoriteQuestions,
  oralLearningEvents,
  oralQuestionNotes,
  oralReviewStates,
} from '~backend/database/tables/oral-study.js'
import { districtChambers, examSessions } from '~backend/database/tables/qualifications.js'
import * as Table from '~backend/runtime/database/Table.js'

import { oralReviewAvailableAt, StudyDayBounds } from '../ReviewReadStatements.js'

const available = availableOralQuestions.as('aq')

const revisions = oralRevisions.as('r')

const noteRevisions = oralRevisions.as('nr')

const eventRevisions = oralRevisions.as('er')

const notes = oralQuestionNotes.as('n')

const states = oralReviewStates.as('s')

const events = oralLearningEvents.as('e')

const favorites = oralFavoriteQuestions.as('f')

const regionalLinks = confirmedExamReports.as('l')

export const QuestionDetailsRow = Schema.Struct({
  questionId: OralQuestionId,
  oralRevisionId: OralRevisionId,
  body: RichContent,
  answer: RichContent,
  expansion: Schema.OptionFromNullOr(RichContent),
  isFavorite: Schema.Boolean,
  hardCount: QuestionCount,
  mediumCount: QuestionCount,
  easyCount: QuestionCount,
  hasEarlierAttempts: Schema.Boolean,
  lastAnsweredAt: Schema.NullOr(DateTimeUtc),
  lastRating: Schema.NullOr(OralSelfAssessment),
  reviewAvailableAt: Schema.NullOr(DateTimeUtc),
  noteText: Schema.NullOr(QuestionNoteText),
  noteUpdatedAt: Schema.NullOr(DateTimeUtc),
  noteRefersToEarlierWording: Schema.NullOr(Schema.Boolean),
  reportedChambers: Schema.Array(Schema.NonEmptyString),
  officialChambers: Schema.Array(Schema.NonEmptyString),
  latestExamSession: Schema.OptionFromNullOr(Schema.NonEmptyString),
  hasRecollectionLink: Schema.Boolean,
  hasOfficialLink: Schema.Boolean,
})

const detailedQuestion = Table.select({
  questionId: available.questionId,
  oralRevisionId: available.revisionId,
  ...revisions.pick('body', 'answer', 'expansion'),
})

export const makeQuestionDetailsStatements = (sql: SqlClient.SqlClient) => {
  const chambers = (kind: RegionalSourceKind) => sql`
    ARRAY(
      SELECT DISTINCT ${districtChambers.shortName}
      FROM ${regionalLinks}
      JOIN ${districtChambers} ON ${districtChambers.id} = ${regionalLinks.districtChamberId}
      WHERE ${regionalLinks.questionId} = ${available.questionId}
        AND ${regionalLinks.sourceKind} = ${kind}
      ORDER BY ${districtChambers.shortName}
    )
  `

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
          WHERE ${regionalLinks.questionId} = ${available.questionId}
            AND ${regionalLinks.districtChamberId} = ${id}
            AND ${regionalLinks.sourceKind} = ${sourceKind}
        )
      `,
    })

  return {
    findDetails: SqlSchema.findOneOption({
      Request: Schema.Struct({
        userId: UserId,
        pathId: QualificationPathId,
        questionId: OralQuestionId,
        districtChamberId: Schema.Option(DistrictChamberId),
        today: StudyDayBounds,
      }),
      Result: QuestionDetailsRow,
      execute: ({ userId, pathId, questionId, districtChamberId, today }) => sql`
        SELECT ${detailedQuestion.columns},
          ${chambers(recollectionRegionalSource)} AS reported_chambers,
          ${chambers(officialRegionalSource)} AS official_chambers,
          (
            SELECT CONCAT_WS(' ', ${examSessions.name}, EXTRACT(YEAR FROM ${examSessions.writtenAt} AT TIME ZONE 'Europe/Warsaw'))
            FROM ${regionalLinks}
            JOIN ${examSessions} ON ${examSessions.id} = ${regionalLinks.examSessionId}
            WHERE ${regionalLinks.questionId} = ${available.questionId}
              AND ${regionalLinks.sourceKind} = ${recollectionRegionalSource}
              AND ${examSessions.isConfirmed}
            ORDER BY ${examSessions.writtenAt} DESC, ${examSessions.id} DESC
            LIMIT 1
          ) AS latest_exam_session,
          ${myChamberLink(districtChamberId, recollectionRegionalSource)} AS has_recollection_link,
          ${myChamberLink(districtChamberId, officialRegionalSource)} AS has_official_link,
          EXISTS (
            SELECT 1
            FROM ${favorites}
            WHERE ${favorites.userId} = ${userId}
              AND ${favorites.questionId} = ${available.questionId}
          ) AS is_favorite,
          history.hard_count, history.medium_count, history.easy_count, history.has_earlier_attempts,
          latest.answered_at AS last_answered_at, latest.last_rating,
          ${oralReviewAvailableAt(sql, today)} AS review_available_at,
          ${notes.body} AS note_text, ${notes.updatedAt} AS note_updated_at,
          CASE
            WHEN ${notes.userId} IS NOT NULL
            THEN COALESCE(${noteRevisions.substantiveRevisionId} <> ${available.substantiveRevisionId}, false)
          END AS note_refers_to_earlier_wording
        FROM ${available}
        JOIN ${revisions} ON ${revisions.id} = ${available.revisionId}
        LEFT JOIN ${notes} ON ${notes.userId} = ${userId}
          AND ${notes.questionId} = ${available.questionId}
        LEFT JOIN ${noteRevisions} ON ${noteRevisions.id} = ${notes.oralRevisionId}
        LEFT JOIN ${states} ON ${states.userId} = ${userId}
          AND ${states.qualificationPathId} = ${pathId}
          AND ${states.questionId} = ${available.questionId}
          AND ${states.substantiveRevisionId} = ${available.substantiveRevisionId}
        CROSS JOIN LATERAL (
          SELECT COUNT(*) FILTER (WHERE ${eventRevisions.substantiveRevisionId} = ${available.substantiveRevisionId} AND ${events.selfAssessment} = 'hard')::integer AS hard_count,
            COUNT(*) FILTER (WHERE ${eventRevisions.substantiveRevisionId} = ${available.substantiveRevisionId} AND ${events.selfAssessment} = 'medium')::integer AS medium_count,
            COUNT(*) FILTER (WHERE ${eventRevisions.substantiveRevisionId} = ${available.substantiveRevisionId} AND ${events.selfAssessment} = 'easy')::integer AS easy_count,
            COALESCE(bool_or(${eventRevisions.substantiveRevisionId} <> ${available.substantiveRevisionId}), false) AS has_earlier_attempts
          FROM ${events}
          JOIN ${eventRevisions} ON ${eventRevisions.id} = ${events.oralRevisionId}
          WHERE ${events.userId} = ${userId}
            AND ${events.qualificationPathId} = ${pathId}
            AND ${events.questionId} = ${available.questionId}
        ) history
        LEFT JOIN LATERAL (
          SELECT ${events.answeredAt}, ${events.selfAssessment} AS last_rating
          FROM ${events}
          JOIN ${eventRevisions} ON ${eventRevisions.id} = ${events.oralRevisionId}
            AND ${eventRevisions.substantiveRevisionId} = ${available.substantiveRevisionId}
          WHERE ${events.userId} = ${userId}
            AND ${events.qualificationPathId} = ${pathId}
            AND ${events.questionId} = ${available.questionId}
          ORDER BY ${events.answeredAt} DESC, ${events.id} DESC
          LIMIT 1
        ) latest ON true
        WHERE ${available.qualificationPathId} = ${pathId}
          AND ${available.questionId} = ${questionId}
        LIMIT 1
      `,
    }),
  }
}
