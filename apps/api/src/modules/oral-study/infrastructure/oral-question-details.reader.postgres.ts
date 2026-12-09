import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  officialRegionalSource,
  recollectionRegionalSource,
  type RegionalSourceKind,
  regionalSourceKindValues,
} from '@inzpro/domain/modules/learning-content/regional-question-link'
import { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import { OralSelfAssessment } from '@inzpro/domain/modules/oral-study/oral-study-session'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Array as Arr, Effect, Option, Schema } from 'effect'
import { SqlClient } from 'effect/sql'
import { StudyReadError } from '~api/modules/oral-study/application/errors.js'
import type { OralQuestionDetails } from '~api/modules/oral-study/domain/oral-question-details.model.js'

import { oralReviewAvailableAt } from './review.reader.postgres.js'

const QuestionDetailsRow = Schema.Struct({
  questionId: OralQuestionId,
  oralRevisionId: OralRevisionId,
  body: RichContent,
  answer: RichContent,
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
  hasRecollectionLink: Schema.Boolean,
  hasOfficialLink: Schema.Boolean,
})

const toQuestionDetails = ({
  hardCount,
  mediumCount,
  easyCount,
  hasEarlierAttempts,
  lastAnsweredAt,
  lastRating,
  reviewAvailableAt,
  noteText,
  noteUpdatedAt,
  noteRefersToEarlierWording,
  hasRecollectionLink,
  hasOfficialLink,
  ...details
}: typeof QuestionDetailsRow.Type): OralQuestionDetails => ({
  ...details,
  learning: {
    hardCount,
    mediumCount,
    easyCount,
    hasEarlierAttempts,
    lastSelfAssessment:
      lastAnsweredAt === null || lastRating === null
        ? Option.none()
        : Option.some({ answeredAt: lastAnsweredAt, rating: lastRating }),
    reviewAvailableAt: Option.fromNullOr(reviewAvailableAt),
  },
  myChamberSourceKinds: regionalSourceKindValues.filter(kind =>
    kind === recollectionRegionalSource ? hasRecollectionLink : hasOfficialLink,
  ),
  note:
    noteText === null || noteUpdatedAt === null || noteRefersToEarlierWording === null
      ? Option.none()
      : Option.some({
          text: noteText,
          updatedAt: noteUpdatedAt,
          refersToEarlierWording: noteRefersToEarlierWording,
        }),
})

export const oralQuestionDetailsReader = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  const myChamberLink = (
    districtChamberId: Option.Option<DistrictChamberId>,
    sourceKind: RegionalSourceKind,
  ) =>
    Option.match(districtChamberId, {
      onNone: () => sql`FALSE`,
      onSome: id =>
        sql`EXISTS (SELECT 1 FROM oral_question_regional_links l WHERE l.question_id=q.id AND l.district_chamber_id=${id} AND l.source_kind=${sourceKind})`,
    })

  return {
    questionDetails: Effect.fn('OralStudyReader.questionDetails')(
      function* (
        userId: UserId,
        pathId: QualificationPathId,
        questionId: OralQuestionId,
        districtChamberId: Option.Option<DistrictChamberId>,
        now: DateTimeUtc,
      ) {
        const rows = yield* sql`SELECT q.id AS question_id,r.id AS oral_revision_id,r.body,r.answer,
 ${myChamberLink(districtChamberId, recollectionRegionalSource)} AS has_recollection_link,
 ${myChamberLink(districtChamberId, officialRegionalSource)} AS has_official_link,
 EXISTS (SELECT 1 FROM oral_favorite_questions f WHERE f.user_id=${userId} AND f.question_id=q.id) AS is_favorite,
 history.hard_count,history.medium_count,history.easy_count,history.has_earlier_attempts,
 latest.answered_at AS last_answered_at,latest.last_rating,
 ${oralReviewAvailableAt(sql, now)} AS review_available_at,
 n.body AS note_text,n.updated_at AS note_updated_at,
 CASE WHEN n.user_id IS NOT NULL THEN coalesce(nr.substantive_revision_id<>r.substantive_revision_id,false) END AS note_refers_to_earlier_wording
 FROM path_oral_questions pq JOIN oral_questions q ON q.id=pq.question_id
 JOIN oral_revisions r ON r.id=q.current_revision_id AND r.published_at IS NOT NULL AND r.withdrawn_at IS NULL
 LEFT JOIN oral_question_notes n ON n.user_id=${userId} AND n.question_id=q.id
 LEFT JOIN oral_revisions nr ON nr.id=n.oral_revision_id
 LEFT JOIN oral_review_states s ON s.user_id=${userId} AND s.qualification_path_id=${pathId} AND s.question_id=q.id AND s.substantive_revision_id=r.substantive_revision_id
 CROSS JOIN LATERAL (
   SELECT count(*) FILTER (WHERE er.substantive_revision_id=r.substantive_revision_id AND e.self_assessment='hard')::integer AS hard_count,
        count(*) FILTER (WHERE er.substantive_revision_id=r.substantive_revision_id AND e.self_assessment='medium')::integer AS medium_count,
        count(*) FILTER (WHERE er.substantive_revision_id=r.substantive_revision_id AND e.self_assessment='easy')::integer AS easy_count,
        coalesce(bool_or(er.substantive_revision_id<>r.substantive_revision_id),false) AS has_earlier_attempts
   FROM oral_learning_events e JOIN oral_revisions er ON er.id=e.oral_revision_id
   WHERE e.user_id=${userId} AND e.qualification_path_id=${pathId} AND e.question_id=q.id
 ) history
 LEFT JOIN LATERAL (
   SELECT e.answered_at,e.self_assessment AS last_rating
   FROM oral_learning_events e JOIN oral_revisions er ON er.id=e.oral_revision_id AND er.substantive_revision_id=r.substantive_revision_id
   WHERE e.user_id=${userId} AND e.qualification_path_id=${pathId} AND e.question_id=q.id
   ORDER BY e.answered_at DESC,e.id DESC LIMIT 1
 ) latest ON true
 WHERE pq.qualification_path_id=${pathId} AND pq.question_id=${questionId} LIMIT 1`

        return Option.map(
          Arr.head(yield* Schema.decodeUnknownEffect(Schema.Array(QuestionDetailsRow))(rows)),
          toQuestionDetails,
        )
      },
      Effect.mapError(cause => new StudyReadError({ cause })),
    ),
  }
})
