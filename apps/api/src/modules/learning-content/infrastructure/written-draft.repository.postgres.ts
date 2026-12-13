import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import {
  QuestionDraftVersion,
  manualQuestionOrigin,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { QuestionReferencePosition } from '@inzpro/domain/modules/learning-content/question-reference'
import {
  cosmeticChange,
  initialRevision,
} from '@inzpro/domain/modules/learning-content/question-revision'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Array as Arr, DateTime, Effect, Layer, Option, Schema } from 'effect'
import { SqlClient, type SqlError } from 'effect/sql'
import { LearningContentWriteError } from '~api/modules/learning-content/application/errors.js'
import { WrittenDraftRepository } from '~api/modules/learning-content/application/written-draft.repository.js'
import type { WrittenDraftContent } from '~api/modules/learning-content/domain/written-draft.model.js'

const EditableQuestionRows = Schema.Array(
  Schema.Struct({
    documentId: ReferenceDocumentId,
    currentRevisionId: QuestionRevisionId,
    published: Schema.Boolean,
    withdrawn: Schema.Boolean,
    draftRevisionId: Schema.OptionFromNullOr(QuestionRevisionId),
    draftVersion: Schema.OptionFromNullOr(QuestionDraftVersion),
    draftVerified: Schema.Boolean,
  }),
)

const EssentialReferenceRows = Schema.Array(
  Schema.Struct({
    position: QuestionReferencePosition,
    currentEditionId: Schema.OptionFromNullOr(DocumentEditionId),
    isCitedInCurrentEdition: Schema.Boolean,
    isLocated: Schema.Boolean,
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

    const insertReferences = Effect.fnUntraced(function* (
      revisionId: QuestionRevisionId,
      references: WrittenDraftContent['references'],
    ) {
      for (const [index, reference] of references.entries()) {
        const position = index + 1
        const address = Option.getOrNull(reference.address)
        const page = Option.getOrNull(reference.page)

        yield* sql`INSERT INTO question_references (written_revision_id,position,document_id,address,pdf_page,kind,is_critical)
 VALUES (${revisionId},${position},${reference.documentId},${address},${page},${reference.kind},${reference.isCritical})`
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
          yield* sql`SELECT q.document_id,q.current_revision_id,current.published_at IS NOT NULL AS published,current.withdrawn_at IS NOT NULL AS withdrawn,
 draft.id AS draft_revision_id,draft.draft_version,draft.verified_at IS NOT NULL AS draft_verified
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
          withdrawn: row.withdrawn,
          draft: Option.map(
            Option.all({ revisionId: row.draftRevisionId, version: row.draftVersion }),
            draft => ({ ...draft, verified: row.draftVerified }),
          ),
        }))
      }, toWriteError),
      documentsExist: Effect.fn('WrittenDraftRepository.documentsExist')(function* (documentIds) {
        const ids = Arr.dedupe(documentIds)

        if (!Arr.isReadonlyArrayNonEmpty(ids)) {
          return true
        }

        const rows = yield* sql`SELECT 1 FROM reference_documents WHERE id IN ${sql.in(ids)}`

        return rows.length === ids.length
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
        yield* insertReferences(draft.revisionId, content.references)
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
          yield* sql`UPDATE question_revisions SET body=${content.body},explanation=${explanation}::jsonb,draft_version=draft_version+1,
 verified_at=NULL,verified_by=NULL,verification_reasoning=NULL
 WHERE id=${revisionId} AND published_at IS NULL RETURNING draft_version AS version`,
        )

        yield* sql`DELETE FROM question_answers WHERE question_revision_id=${revisionId}`
        yield* insertAnswers(revisionId, content.answers)
        yield* sql`DELETE FROM question_references WHERE written_revision_id=${revisionId}`
        yield* insertReferences(revisionId, content.references)

        return version
      }, toWriteError),
      essentialReferences: Effect.fn('WrittenDraftRepository.essentialReferences')(function* (
        revisionId,
      ) {
        const rows = yield* sql`SELECT r.position,e.id AS current_edition_id,
 (e.id IS NOT NULL
 AND (r.address IS NULL OR EXISTS(SELECT 1 FROM document_section_contents s WHERE s.edition_id=e.id AND s.address=r.address))
 AND (r.pdf_page IS NULL OR r.pdf_page<=pdf.page_count)) IS TRUE AS is_cited_in_current_edition,
 (r.address IS NOT NULL OR r.pdf_page IS NOT NULL OR (pdf.page_count IS NULL
 AND NOT EXISTS(SELECT 1 FROM document_section_contents s WHERE s.edition_id=e.id))) AS is_located
 FROM question_references r
 JOIN reference_documents d ON d.id=r.document_id
 LEFT JOIN document_editions e ON e.id=d.current_edition_id AND e.published_at IS NOT NULL
 LEFT JOIN content_assets pdf ON pdf.id=e.pdf_asset_id
 WHERE r.written_revision_id=${revisionId} AND r.is_critical ORDER BY r.position`

        return yield* Schema.decodeUnknownEffect(EssentialReferenceRows)(rows)
      }, toWriteError),
      recordReferenceVerification: Effect.fn('WrittenDraftRepository.recordReferenceVerification')(
        function* (revisionId, { position, editionId, reasoning }) {
          yield* sql`UPDATE question_references SET verified_edition_id=${editionId},verification_reasoning=${reasoning}
 WHERE written_revision_id=${revisionId} AND position=${position}`
        },
        toWriteError,
      ),
      recordVerification: Effect.fn('WrittenDraftRepository.recordVerification')(function* (
        revisionId,
        { verifierId, verifiedAt, expertReasoning },
      ) {
        const verifiedTime = DateTime.formatIso(verifiedAt)
        const reasoning = Option.getOrNull(expertReasoning)

        yield* sql`UPDATE question_revisions SET verified_at=${verifiedTime},verified_by=${verifierId},verification_reasoning=${reasoning}
 WHERE id=${revisionId} AND published_at IS NULL`
      }, toWriteError),
      publishDraft: Effect.fn('WrittenDraftRepository.publishDraft')(function* ({
        questionId,
        revisionId,
        changeKind,
      }) {
        yield* sql`UPDATE question_revisions r SET change_kind=${changeKind},published_at=clock_timestamp(),
 substantive_revision_id=CASE WHEN ${changeKind}::text=${cosmeticChange}
 THEN (SELECT current.substantive_revision_id FROM written_questions q JOIN question_revisions current ON current.id=q.current_revision_id WHERE q.id=r.question_id)
 ELSE r.id END
 WHERE r.id=${revisionId} AND r.published_at IS NULL`
        yield* sql`UPDATE written_questions SET current_revision_id=${revisionId} WHERE id=${questionId}`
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
