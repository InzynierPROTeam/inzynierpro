import type { UserId } from '@inzpro/domain/modules/identity/user'
import { DateTime, Effect, Schema } from 'effect'
import { SqlClient } from 'effect/sql'

const Presence = Schema.Tuple([Schema.Struct({ present: Schema.Boolean })])

const InsertedSet = Schema.Tuple([Schema.Struct({ id: Schema.String })])

const recalledOralQuestions = [
  {
    text: 'Proszę omówić obowiązki kierownika budowy przy przejmowaniu terenu budowy.',
    wordingCertainty: 'verbatim',
    note: null,
  },
  {
    text: 'Kiedy wymagane jest pozwolenie na użytkowanie obiektu budowlanego?',
    wordingCertainty: 'meaning_certain',
    note: 'Komisja dopytywała o kategorie obiektów z załącznika do Prawa budowlanego.',
  },
  {
    text: 'Jakie są zasady prowadzenia dziennika budowy w formie elektronicznej?',
    wordingCertainty: 'unsure',
    note: null,
  },
] as const

export const seedDemoRecalledQuestionSet = Effect.fn(
  'Seed.RecalledQuestionSets.seedDemoRecalledQuestionSet',
)(function* (
  userId: UserId,
  now: DateTime.Utc,
  context: { readonly oralPath: string; readonly examSession: string },
) {
  const sql = yield* SqlClient.SqlClient

  const [sets] =
    yield* sql`SELECT EXISTS (SELECT 1 FROM recalled_question_sets WHERE user_id=${userId}) AS present`.pipe(
      Effect.flatMap(Schema.decodeUnknownEffect(Presence)),
    )

  if (sets.present) {
    return
  }

  const createdAt = DateTime.formatIso(DateTime.subtract(now, { days: 3 }))

  const [{ id }] =
    yield* sql`INSERT INTO recalled_question_sets (user_id,submission_id,qualification_path_id,exam_session_id,district_chamber_id,exam_part,exam_date,created_at)
 SELECT ${userId},uuidv7(),${context.oralPath},${context.examSession},a.district_chamber_id,'oral',g.oral_exam_date,${createdAt}
 FROM user_qualification_paths a JOIN user_exam_goals g ON g.user_id=a.user_id AND g.qualification_path_id=a.qualification_path_id
 WHERE a.user_id=${userId} AND a.qualification_path_id=${context.oralPath} ORDER BY g.version DESC LIMIT 1
 RETURNING id`.pipe(Effect.flatMap(Schema.decodeUnknownEffect(InsertedSet)))

  for (const [index, question] of recalledOralQuestions.entries()) {
    yield* sql`INSERT INTO recalled_questions (recalled_question_set_id,position,text,wording_certainty,note,created_at)
 VALUES (${id},${index + 1},${question.text},${question.wordingCertainty},${question.note},${createdAt})`
  }
})
