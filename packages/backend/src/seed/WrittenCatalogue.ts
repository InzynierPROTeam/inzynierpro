import {
  cosmeticChange,
  initialRevision,
} from '@inzpro/domain/modules/learning-content/question-revision'
import {
  type AnyRichContentNode,
  type Image,
  RichContent,
  richContentVersion,
  type Text,
} from '@inzpro/rich-content/rich-content'
import { Effect, Schema } from 'effect'
import { SqlClient } from 'effect/sql'

import { catalogueId } from './CatalogueId.js'
import { seedContentAssets, stairRiserHeightAssetId } from './ContentAssets.js'
import { seedPathScopes } from './PathScopeCatalogue.js'
import {
  seedQuestionReferences,
  verifiedDraftReferences,
  writtenLaterRevisionReferences,
  writtenQuestionReferences,
} from './QuestionReferences.js'
import { seedReferenceDocuments } from './ReferenceDocuments.js'
import { paragraph } from './RichText.js'
import {
  buildingLaw,
  draftQuestion,
  laterRevisions,
  publishedQuestionFix,
  questions,
  verifiedDraftQuestion,
} from './WrittenContent.js'

const explanationJson = (text: ReadonlyArray<Text>, figure?: Image['attrs']) => {
  const blocks: ReadonlyArray<AnyRichContentNode> = [
    paragraph(...text),
    ...(figure === undefined ? [] : [{ type: 'image', attrs: figure }]),
  ]

  return Schema.decodeEffect(RichContent)({
    version: richContentVersion,
    doc: { type: 'doc', content: blocks },
  }).pipe(Effect.map(content => JSON.stringify(content)))
}

type SeedDraft = {
  readonly questionId: string
  readonly revisionId: string
  readonly answerGroup: number
  readonly body: string
  readonly answers: ReadonlyArray<string>
  readonly explanation: ReadonlyArray<Text>
}

const insertDraft = Effect.fn('Seed.WrittenCatalogue.insertDraft')(function* (draft: SeedDraft) {
  const sql = yield* SqlClient.SqlClient
  const explanation = yield* explanationJson(draft.explanation)

  const inserted =
    yield* sql`INSERT INTO question_revisions (id,question_id,body,explanation) VALUES (${draft.revisionId},${draft.questionId},${draft.body},${explanation}::jsonb) ON CONFLICT DO NOTHING RETURNING id`

  if (inserted.length === 0) {
    return false
  }

  for (const [index, text] of draft.answers.entries()) {
    const answerId = catalogueId('49', draft.answerGroup * 10 + index + 1)
    const isCorrect = index === 0
    yield* sql`INSERT INTO question_answers (id,question_revision_id,text,is_correct) VALUES (${answerId},${draft.revisionId},${text},${isCorrect})`
  }

  return true
})

const seedNewQuestionDraft = Effect.fn('Seed.WrittenCatalogue.seedNewQuestionDraft')(function* (
  draft: SeedDraft & { readonly documentId: string },
  cataloguePathIds: ReadonlyArray<string>,
) {
  const sql = yield* SqlClient.SqlClient
  const { documentId, questionId, revisionId } = draft

  yield* sql`INSERT INTO written_questions (id, document_id) VALUES (${questionId}, ${documentId}) ON CONFLICT DO NOTHING`

  if (!(yield* insertDraft(draft))) {
    return false
  }

  yield* sql`UPDATE written_questions SET current_revision_id=${revisionId} WHERE id=${questionId}`

  for (const pathId of cataloguePathIds) {
    yield* sql`INSERT INTO path_questions (qualification_path_id, document_id, question_id)
        VALUES (${pathId}, ${documentId}, ${questionId}) ON CONFLICT DO NOTHING`
  }

  return true
})

const seedVerifiedDraftQuestion = Effect.fn('Seed.WrittenCatalogue.seedVerifiedDraftQuestion')(
  function* (cataloguePathIds: ReadonlyArray<string>) {
    const sql = yield* SqlClient.SqlClient
    const revisionId = catalogueId('48', 2)

    const inserted = yield* seedNewQuestionDraft(
      { ...verifiedDraftQuestion, questionId: catalogueId('30', 101), revisionId, answerGroup: 1 },
      cataloguePathIds,
    )

    if (!inserted) {
      return
    }

    yield* seedQuestionReferences({ writtenRevisionId: revisionId }, verifiedDraftReferences)
    yield* sql`UPDATE question_references r SET verified_edition_id=d.current_edition_id,verification_reasoning=${verifiedDraftQuestion.verificationReasoning}
      FROM reference_documents d WHERE d.id=r.document_id AND r.written_revision_id=${revisionId} AND r.is_critical`
    yield* sql`UPDATE question_revisions SET verified_at=clock_timestamp() WHERE id=${revisionId}`
  },
)

const seedPublishedQuestionFix = Effect.fn('Seed.WrittenCatalogue.seedPublishedQuestionFix')(
  function* () {
    const { questionNumber, revisionId } = publishedQuestionFix

    const inserted = yield* insertDraft({
      ...publishedQuestionFix,
      questionId: catalogueId('30', questionNumber),
      answerGroup: 2,
    })

    if (inserted) {
      yield* seedQuestionReferences(
        { writtenRevisionId: revisionId },
        writtenQuestionReferences[questionNumber - 1] ?? [],
      )
    }
  },
)

export const seedWrittenCatalogue = Effect.fn('Seed.WrittenCatalogue.seedWrittenCatalogue')(
  function* (cataloguePathIds: ReadonlyArray<string>) {
    const sql = yield* SqlClient.SqlClient
    yield* seedContentAssets
    yield* seedReferenceDocuments

    yield* seedPathScopes(cataloguePathIds)

    for (const [questionIndex, question] of questions.entries()) {
      const n = questionIndex + 1
      const questionId = catalogueId('30', n)
      const revisionId = catalogueId('43', n)
      const { documentId } = question
      const explanation = yield* explanationJson(question.explanation, question.figure)
      yield* sql`INSERT INTO written_questions (id, document_id) VALUES (${questionId}, ${documentId}) ON CONFLICT DO NOTHING`
      yield* sql`INSERT INTO question_revisions (id,question_id,body,explanation,change_kind,substantive_revision_id)
        VALUES (${revisionId},${questionId},${question.body},${explanation}::jsonb,${initialRevision},${revisionId}) ON CONFLICT DO NOTHING`

      const revisions =
        yield* sql`SELECT published_at FROM question_revisions WHERE id=${revisionId} LIMIT 1`

      if (revisions[0]?.publishedAt === null) {
        for (const [index, text] of question.answers.entries()) {
          const answerId = catalogueId('44', n * 10 + index + 1)
          const isCorrect = index === 0
          yield* sql`INSERT INTO question_answers (id,question_revision_id,text,is_correct) VALUES (${answerId},${revisionId},${text},${isCorrect}) ON CONFLICT DO NOTHING`
        }

        yield* seedQuestionReferences(
          { writtenRevisionId: revisionId },
          writtenQuestionReferences[questionIndex] ?? [],
        )
        yield* sql`UPDATE question_revisions SET published_at=clock_timestamp() WHERE id=${revisionId}`
      }

      yield* sql`UPDATE written_questions SET current_revision_id = ${revisionId} WHERE id = ${questionId} AND (current_revision_id IS NULL OR current_revision_id = ${catalogueId('41', n)})`
      yield* sql`INSERT INTO path_questions (qualification_path_id, document_id, question_id)
        VALUES ('10000000-0000-7000-8000-000000000001', ${documentId}, ${questionId}) ON CONFLICT DO NOTHING`
    }

    for (const revision of laterRevisions) {
      const n = revision.questionNumber
      const questionId = catalogueId('30', n)
      const previousId = catalogueId('43', n)
      const revisionId = catalogueId('45', n)

      const substantiveRevisionId = revision.changeKind === cosmeticChange ? previousId : revisionId

      const explanation = yield* explanationJson(revision.explanation)

      yield* sql`INSERT INTO question_revisions (id,question_id,body,explanation,change_kind,substantive_revision_id)
        VALUES (${revisionId},${questionId},${revision.body},${explanation}::jsonb,${revision.changeKind},${substantiveRevisionId}) ON CONFLICT DO NOTHING`

      const revisions =
        yield* sql`SELECT published_at FROM question_revisions WHERE id=${revisionId} LIMIT 1`

      if (revisions[0]?.publishedAt === null) {
        for (const [index, text] of revision.answers.entries()) {
          const answerId = catalogueId('46', n * 10 + index + 1)
          const isCorrect = index === 0
          yield* sql`INSERT INTO question_answers (id,question_revision_id,text,is_correct) VALUES (${answerId},${revisionId},${text},${isCorrect}) ON CONFLICT DO NOTHING`
        }

        yield* seedQuestionReferences(
          { writtenRevisionId: revisionId },
          writtenLaterRevisionReferences.get(n) ?? [],
        )
        yield* sql`UPDATE question_revisions SET published_at=clock_timestamp() WHERE id=${revisionId}`
      }

      yield* sql`UPDATE written_questions SET current_revision_id=${revisionId} WHERE id=${questionId} AND current_revision_id=${previousId}`
    }

    for (const n of [1, 2, 4]) {
      yield* sql`INSERT INTO path_questions (qualification_path_id, document_id, question_id)
        VALUES ('10000000-0000-7000-8000-000000000002', ${buildingLaw}, ${catalogueId('30', n)}) ON CONFLICT DO NOTHING`
    }

    for (const pathId of cataloguePathIds) {
      if (pathId === catalogueId('10', 2)) {
        continue
      }

      yield* sql`INSERT INTO path_questions (qualification_path_id,document_id,question_id) SELECT ${pathId},q.document_id,q.id FROM written_questions q WHERE q.id IN ${sql.in(questions.map((_, index) => catalogueId('30', index + 1)))} ON CONFLICT DO NOTHING`
    }

    yield* seedNewQuestionDraft(
      {
        ...draftQuestion,
        questionId: catalogueId('30', 100),
        revisionId: catalogueId('48', 1),
        answerGroup: 0,
      },
      cataloguePathIds,
    )
    yield* seedVerifiedDraftQuestion(cataloguePathIds)
    yield* seedPublishedQuestionFix()

    for (const [number, status, description] of [
      [3, 'proposed', 'Pomiar wysokości balustrady do wierzchu poręczy'],
      [7, 'confirmed', 'Szerokość drzwi w świetle ościeżnicy'],
      [8, 'rejected', 'Szerokość użytkowa biegu schodów'],
      [10, 'cancelled', 'Wysokość pomieszczenia w świetle'],
      [9, 'fulfilled', 'Wysokość stopnia schodów'],
      [14, 'proposed', 'Odległość ściany z oknem od granicy działki'],
    ] as const) {
      const proposal = {
        questionId: catalogueId('30', number),
        field: 'explanation',
        placement: 'end',
        reason: 'dimensions',
        description,
        ...(number === 14
          ? { kind: 'act_figure', editionId: catalogueId('21', 2) }
          : {
              kind: 'illustration',
              prompt: 'Narysuj przekrój z linią wymiarową. ' + description + '. Bez logotypów.',
            }),
      }

      const decisionReason = {
        proposed: null,
        rejected: 'Wystarczy opis.',
        cancelled: 'Zmieniono zakres.',
        confirmed: 'Rysunek wyjaśnia sposób pomiaru.',
        fulfilled: 'Rysunek wyjaśnia sposób pomiaru.',
      }[status]

      const fulfilled = status === 'fulfilled'
      yield* sql`INSERT INTO image_requests (id,proposal,status,decision_reason,asset_id,draft_id)
     VALUES (${catalogueId('86', number)},${JSON.stringify(proposal)}::jsonb,${status},
     ${decisionReason},
     ${fulfilled ? stairRiserHeightAssetId : null},${fulfilled ? catalogueId('43', number) : null}) ON CONFLICT DO NOTHING`
    }
  },
)
