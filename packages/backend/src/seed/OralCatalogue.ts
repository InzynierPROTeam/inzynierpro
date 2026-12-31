import {
  initialRevision,
  substantiveChange,
} from '@inzpro/domain/modules/learning-content/question-revision'
import {
  type AnyRichContentNode,
  RichContent,
  richContentVersion,
} from '@inzpro/rich-content/rich-content'
import { Effect, Schema } from 'effect'
import { SqlClient } from 'effect/sql'

import { catalogueId } from './CatalogueId.js'
import { questions, substantiveRevision } from './OralContent.js'
import { seedOralKnowledgeChecks } from './OralKnowledgeChecks.js'
import { seedOralRegionalLinks } from './OralRegionalLinks.js'
import {
  oralQuestionReferences,
  oralSubstantiveRevisionReferences,
  seedQuestionReferences,
} from './QuestionReferences.js'
import { plain } from './RichText.js'
import { paragraph } from './RichText.js'

const contentJson = (blocks: ReadonlyArray<AnyRichContentNode>) =>
  Schema.decodeEffect(RichContent)({
    version: richContentVersion,
    doc: { type: 'doc', content: blocks },
  }).pipe(Effect.map(content => JSON.stringify(content)))

const pathWithoutOralMaterial = catalogueId('10', 3)

const categories = [
  { id: catalogueId('32', 1), name: 'Proces inwestycyjny i pozwolenie na budowę' },
  { id: catalogueId('32', 2), name: 'Uczestnicy procesu budowlanego' },
  { id: catalogueId('32', 3), name: 'Warunki techniczne w projektowaniu' },
] as const

export const seedOralCatalogue = Effect.fn('Seed.OralCatalogue.seedOralCatalogue')(function* (
  pathIds: ReadonlyArray<string>,
) {
  const sql = yield* SqlClient.SqlClient
  const oralPathIds = pathIds.filter(pathId => pathId !== pathWithoutOralMaterial)

  for (const category of categories) {
    yield* sql`INSERT INTO oral_question_categories (id,name) VALUES (${category.id},${category.name}) ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name`
  }

  for (const index of [1, 2]) {
    yield* sql`INSERT INTO oral_question_categories (id,name,kind,document_id)
      SELECT ${catalogueId('32', categories.length + index)},title,'document',id FROM reference_documents
      WHERE id=${catalogueId('20', index)}
      ON CONFLICT (document_id) DO NOTHING`
  }

  for (const pathId of oralPathIds) {
    for (const [index, category] of categories.entries()) {
      yield* sql`INSERT INTO path_oral_categories (qualification_path_id,category_id,position) VALUES (${pathId},${category.id},${index + 1})
        ON CONFLICT (qualification_path_id,category_id) DO UPDATE SET position=EXCLUDED.position`
    }
  }

  const positions = new Map<number, number>()

  for (const [questionIndex, entry] of questions.entries()) {
    const questionNumber = questionIndex + 1
    const questionId = catalogueId('33', questionNumber)
    const revisionId = catalogueId('34', questionNumber)
    const categoryId = catalogueId('32', entry.category)
    const position = (positions.get(entry.category) ?? 0) + 1
    positions.set(entry.category, position)

    const body = yield* contentJson([paragraph(plain(entry.question))])
    const answer = yield* contentJson(entry.answer)

    yield* sql`INSERT INTO oral_questions (id,category_id,category_position) VALUES (${questionId},${categoryId},${position}) ON CONFLICT (id) DO NOTHING`
    yield* sql`INSERT INTO oral_revisions (id,question_id,body,body_text,answer,change_kind,substantive_revision_id)
    VALUES (${revisionId},${questionId},${body}::jsonb,${entry.question},${answer}::jsonb,${initialRevision},${revisionId}) ON CONFLICT DO NOTHING`

    const revisions =
      yield* sql`SELECT published_at FROM oral_revisions WHERE id=${revisionId} LIMIT 1`

    if (revisions[0]?.publishedAt === null) {
      yield* seedQuestionReferences(
        { oralRevisionId: revisionId },
        oralQuestionReferences[questionIndex] ?? [],
      )
      yield* sql`UPDATE oral_revisions SET published_at=clock_timestamp() WHERE id=${revisionId}`
    }

    yield* sql`UPDATE oral_questions SET current_revision_id=${revisionId} WHERE id=${questionId} AND current_revision_id IS NULL`

    for (const index of [1, 2]) {
      yield* sql`INSERT INTO oral_question_categories (id,name,kind,document_id)
      SELECT ${catalogueId('32', categories.length + index)},title,'document',id FROM reference_documents
      WHERE id=${catalogueId('20', index)}
      ON CONFLICT (document_id) DO NOTHING`
    }

    for (const pathId of oralPathIds) {
      yield* sql`INSERT INTO path_oral_questions (qualification_path_id,category_id,question_id) VALUES (${pathId},${categoryId},${questionId}) ON CONFLICT DO NOTHING`
    }
  }

  const { questionNumber } = substantiveRevision
  const questionId = catalogueId('33', questionNumber)
  const previousId = catalogueId('34', questionNumber)
  const revisionId = catalogueId('35', questionNumber)
  const body = yield* contentJson([paragraph(plain(substantiveRevision.question))])
  const answer = yield* contentJson(substantiveRevision.answer)

  yield* sql`INSERT INTO oral_revisions (id,question_id,body,body_text,answer,change_kind,substantive_revision_id)
  VALUES (${revisionId},${questionId},${body}::jsonb,${substantiveRevision.question},${answer}::jsonb,${substantiveChange},${revisionId}) ON CONFLICT DO NOTHING`

  const substantiveRevisions =
    yield* sql`SELECT published_at FROM oral_revisions WHERE id=${revisionId} LIMIT 1`

  if (substantiveRevisions[0]?.publishedAt === null) {
    yield* seedQuestionReferences({ oralRevisionId: revisionId }, oralSubstantiveRevisionReferences)
    yield* sql`UPDATE oral_revisions SET published_at=clock_timestamp() WHERE id=${revisionId}`
  }

  yield* sql`UPDATE oral_questions SET current_revision_id=${revisionId} WHERE id=${questionId} AND current_revision_id=${previousId}`

  const draftQuestionId = catalogueId('33', 101)
  const draftRevisionId = catalogueId('34', 101)
  const categoryId = categories[1].id
  const prompt = 'Jak przygotować przekazanie obowiązków kierownika budowy?'
  const draftBody = yield* contentJson([paragraph(plain(prompt))])

  const draftAnswer = yield* contentJson([
    paragraph(
      plain(
        'Należy wspólnie sprawdzić stan robót i zabezpieczenia terenu, przekazać dokumentację oraz odnotować stan zaawansowania prac i przejęcie obowiązków w dzienniku budowy.',
      ),
    ),
  ])

  yield* sql`INSERT INTO oral_questions (id,category_id,category_position)
    SELECT ${draftQuestionId},${categoryId},COALESCE(MAX(category_position),0)+1
    FROM oral_questions WHERE category_id=${categoryId}
    ON CONFLICT (id) DO NOTHING`
  yield* sql`INSERT INTO oral_revisions (id,question_id,body,body_text,answer,substantive_revision_id,verified_at,verification_reasoning)
    VALUES (${draftRevisionId},${draftQuestionId},${draftBody}::jsonb,${prompt},${draftAnswer}::jsonb,${draftRevisionId},clock_timestamp(),'Sprawdzono kolejność czynności przy przekazaniu budowy.')
    ON CONFLICT (id) DO NOTHING`
  yield* sql`UPDATE oral_questions SET current_revision_id=${draftRevisionId} WHERE id=${draftQuestionId} AND current_revision_id IS NULL`

  for (const pathId of oralPathIds) {
    yield* sql`INSERT INTO path_oral_questions (qualification_path_id,category_id,question_id)
      VALUES (${pathId},${categoryId},${draftQuestionId}) ON CONFLICT DO NOTHING`
  }

  yield* seedOralKnowledgeChecks()
  yield* seedOralRegionalLinks()
})
