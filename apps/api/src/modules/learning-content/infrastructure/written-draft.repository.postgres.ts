import {
  QuestionDraftVersion,
  manualQuestionOrigin,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { initialRevision } from '@inzpro/domain/modules/learning-content/question-revision'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Layer, Option, Schema } from 'effect'
import { SqlClient, type SqlError } from 'effect/sql'
import { LearningContentWriteError } from '~api/modules/learning-content/application/errors.js'
import { WrittenDraftRepository } from '~api/modules/learning-content/application/written-draft.repository.js'
import type { WrittenDraftContent } from '~api/modules/learning-content/domain/written-draft.model.js'

const EditableQuestionRows = Schema.Array(
  Schema.Struct({
    documentId: ReferenceDocumentId,
    currentRevisionId: QuestionRevisionId,
    published: Schema.Boolean,
    draftRevisionId: Schema.OptionFromNullOr(QuestionRevisionId),
    draftVersion: Schema.OptionFromNullOr(QuestionDraftVersion),
  }),
)

const PathRows = Schema.Array(Schema.Struct({ pathId: QualificationPathId }))

const CreatedQuestion = Schema.Tuple([Schema.Struct({ id: WrittenQuestionId })])

const CreatedDraft = Schema.Tuple([
  Schema.Struct({ revisionId: QuestionRevisionId, version: QuestionDraftVersion }),
])

const SavedDraft = Schema.Tuple([Schema.Struct({ version: QuestionDraftVersion })])

const writeFailure = (cause: SqlError.SqlError | Schema.SchemaError) =>
  new LearningContentWriteError({ cause })

const toWriteError = Effect.mapError(writeFailure)

export const WrittenDraftRepositoryLive = Layer.effect(
  WrittenDraftRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    const insertAnswers = Effect.fnUntraced(function* (
      revisionId: QuestionRevisionId,
      answers: WrittenDraftContent['answers'],
    ) {
      for (const answer of answers) {
        yield* sql`INSERT INTO question_answers (question_revision_id,text,is_correct) VALUES (${revisionId},${answer.text},${answer.isCorrect})`
      }
    })

    const deleteRevision = Effect.fnUntraced(function* (revisionId: QuestionRevisionId) {
      yield* sql`DELETE FROM question_references WHERE written_revision_id=${revisionId}`
      yield* sql`DELETE FROM question_revisions WHERE id=${revisionId} AND published_at IS NULL`
    })

    return WrittenDraftRepository.of({
      lockQuestion: Effect.fn('WrittenDraftRepository.lockQuestion')(function* (questionId) {
        yield* sql`SELECT id FROM written_questions WHERE id=${questionId} FOR UPDATE`

        const rows =
          yield* sql`SELECT q.document_id,q.current_revision_id,current.published_at IS NOT NULL AS published,draft.id AS draft_revision_id,draft.draft_version
 FROM written_questions q
 JOIN question_revisions current ON current.id=q.current_revision_id
 LEFT JOIN question_revisions draft ON draft.question_id=q.id AND draft.published_at IS NULL
 WHERE q.id=${questionId} LIMIT 1`

        const [question] = yield* Schema.decodeUnknownEffect(EditableQuestionRows)(rows)

        return Option.map(Option.fromUndefinedOr(question), row => ({
          id: questionId,
          documentId: row.documentId,
          currentRevisionId: row.currentRevisionId,
          published: row.published,
          draft: Option.all({ revisionId: row.draftRevisionId, version: row.draftVersion }),
        }))
      }, toWriteError),
      documentExists: Effect.fn('WrittenDraftRepository.documentExists')(function* (documentId) {
        const rows = yield* sql`SELECT 1 FROM reference_documents WHERE id=${documentId} LIMIT 1`

        return rows.length > 0
      }, toWriteError),
      pathIdsWithDocument: Effect.fn('WrittenDraftRepository.pathIdsWithDocument')(function* (
        documentId,
      ) {
        const rows =
          yield* sql`SELECT qualification_path_id AS path_id FROM path_documents WHERE document_id=${documentId}`

        const decoded = yield* Schema.decodeUnknownEffect(PathRows)(rows)

        return decoded.map(row => row.pathId)
      }, toWriteError),
      assignedPathIds: Effect.fn('WrittenDraftRepository.assignedPathIds')(function* (questionId) {
        const rows =
          yield* sql`SELECT qualification_path_id AS path_id FROM path_questions WHERE question_id=${questionId}`

        const decoded = yield* Schema.decodeUnknownEffect(PathRows)(rows)

        return decoded.map(row => row.pathId)
      }, toWriteError),
      createQuestion: Effect.fn('WrittenDraftRepository.createQuestion')(function* ({
        documentId,
        authorId,
        content,
      }) {
        const [{ id: questionId }] = yield* Schema.decodeUnknownEffect(CreatedQuestion)(
          yield* sql`INSERT INTO written_questions (document_id) VALUES (${documentId}) RETURNING id`,
        )

        const explanation = JSON.stringify(content.explanation)

        const [draft] = yield* Schema.decodeUnknownEffect(CreatedDraft)(
          yield* sql`WITH revision AS (SELECT uuidv7() AS id)
 INSERT INTO question_revisions (id,question_id,body,explanation,change_kind,substantive_revision_id,author_id,origin)
 SELECT revision.id,${questionId},${content.body},${explanation}::jsonb,${initialRevision},revision.id,${authorId},${manualQuestionOrigin} FROM revision
 RETURNING id AS revision_id,draft_version AS version`,
        )

        yield* insertAnswers(draft.revisionId, content.answers)
        yield* sql`UPDATE written_questions SET current_revision_id=${draft.revisionId} WHERE id=${questionId}`

        return { questionId, ...draft }
      }, toWriteError),
      copyRevisionToDraft: Effect.fn('WrittenDraftRepository.copyRevisionToDraft')(function* ({
        questionId,
        sourceRevisionId,
        authorId,
      }) {
        const [draft] = yield* Schema.decodeUnknownEffect(CreatedDraft)(
          yield* sql`INSERT INTO question_revisions (question_id,body,explanation,author_id,origin)
 SELECT question_id,body,explanation,${authorId},${manualQuestionOrigin} FROM question_revisions WHERE id=${sourceRevisionId}
 RETURNING id AS revision_id,draft_version AS version`,
        )

        yield* sql`INSERT INTO question_answers (question_revision_id,text,is_correct)
 SELECT ${draft.revisionId},text,is_correct FROM question_answers WHERE question_revision_id=${sourceRevisionId} ORDER BY created_at,id`
        yield* sql`INSERT INTO question_references (written_revision_id,position,document_id,address,pdf_page,kind,is_critical)
 SELECT ${draft.revisionId},position,document_id,address,pdf_page,kind,is_critical FROM question_references WHERE written_revision_id=${sourceRevisionId}`

        return { questionId, ...draft }
      }, toWriteError),
      saveDraft: Effect.fn('WrittenDraftRepository.saveDraft')(function* (revisionId, content) {
        const explanation = JSON.stringify(content.explanation)

        const [{ version }] = yield* Schema.decodeUnknownEffect(SavedDraft)(
          yield* sql`UPDATE question_revisions SET body=${content.body},explanation=${explanation}::jsonb,draft_version=draft_version+1
 WHERE id=${revisionId} AND published_at IS NULL RETURNING draft_version AS version`,
        )

        yield* sql`DELETE FROM question_answers WHERE question_revision_id=${revisionId}`
        yield* insertAnswers(revisionId, content.answers)

        return version
      }, toWriteError),
      discardDraft: Effect.fn('WrittenDraftRepository.discardDraft')(function* (revisionId) {
        yield* deleteRevision(revisionId)
      }, toWriteError),
      removeUnpublishedQuestion: Effect.fn('WrittenDraftRepository.removeUnpublishedQuestion')(
        function* (questionId) {
          const rows =
            yield* sql`SELECT id AS revision_id,draft_version AS version FROM question_revisions WHERE question_id=${questionId} AND published_at IS NULL LIMIT 1`

          const [draft] = yield* Schema.decodeUnknownEffect(CreatedDraft)(rows)

          yield* sql`UPDATE written_questions SET current_revision_id=NULL WHERE id=${questionId}`
          yield* sql`DELETE FROM path_questions WHERE question_id=${questionId}`
          yield* deleteRevision(draft.revisionId)
          yield* sql`DELETE FROM written_questions WHERE id=${questionId}`
        },
        toWriteError,
      ),
      assignPaths: Effect.fn('WrittenDraftRepository.assignPaths')(function* (
        questionId,
        documentId,
        pathIds,
      ) {
        for (const pathId of pathIds) {
          yield* sql`INSERT INTO path_questions (qualification_path_id,document_id,question_id) VALUES (${pathId},${documentId},${questionId})`
        }
      }, toWriteError),
      unassignPaths: Effect.fn('WrittenDraftRepository.unassignPaths')(function* (
        questionId,
        pathIds,
      ) {
        for (const pathId of pathIds) {
          yield* sql`DELETE FROM path_questions WHERE question_id=${questionId} AND qualification_path_id=${pathId}`
        }
      }, toWriteError),
      recordPathChanges: Effect.fn('WrittenDraftRepository.recordPathChanges')(function* ({
        questionId,
        actorId,
        changedAt,
        changes,
      }) {
        const changedAtIso = DateTime.formatIso(changedAt)

        for (const { pathId, change } of changes) {
          yield* sql`INSERT INTO written_question_path_changes (question_id,qualification_path_id,actor_id,change,changed_at)
 VALUES (${questionId},${pathId},${actorId},${change},${changedAtIso})`
        }
      }, toWriteError),
    })
  }),
)
