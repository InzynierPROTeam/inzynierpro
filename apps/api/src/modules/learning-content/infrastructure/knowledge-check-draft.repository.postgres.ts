import {
  KnowledgeCheckFormat,
  OralKnowledgeCheckId,
  OralKnowledgeCheckRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import {
  QuestionDraftVersion,
  manualQuestionOrigin,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { AnyRichContent } from '@inzpro/rich-content/rich-content'
import { Array as Arr, Effect, Layer, Option, Schema } from 'effect'
import { SqlClient, type SqlError } from 'effect/sql'

import { LearningContentWriteError } from '../application/errors.js'
import { KnowledgeCheckDraftRepository } from '../application/knowledge-check-draft.repository.js'
import type { KnowledgeCheckDraftContent } from '../domain/knowledge-check-draft.model.js'

const EditableCheckRows = Schema.Array(
  Schema.Struct({
    currentRevisionId: OralKnowledgeCheckRevisionId,
    published: Schema.Boolean,
    withdrawn: Schema.Boolean,
    outdated: Schema.Boolean,
    draftRevisionId: Schema.OptionFromNullOr(OralKnowledgeCheckRevisionId),
    draftVersion: Schema.OptionFromNullOr(QuestionDraftVersion),
  }),
)

const CreatedCheck = Schema.Tuple([Schema.Struct({ id: OralKnowledgeCheckId })])

const CreatedDraft = Schema.Tuple([
  Schema.Struct({ revisionId: OralKnowledgeCheckRevisionId, version: QuestionDraftVersion }),
])

const SavedDraft = Schema.Tuple([Schema.Struct({ version: QuestionDraftVersion })])

const PublishableRows = Schema.Array(
  Schema.Struct({ format: KnowledgeCheckFormat, explanation: AnyRichContent }),
)

const OptionRows = Schema.Array(Schema.Struct({ text: Schema.String, isCorrect: Schema.Boolean }))

type OptionInsert = {
  readonly knowledgeCheckRevisionId: OralKnowledgeCheckRevisionId
  readonly optionPosition: number
  readonly text: string
  readonly isCorrect: boolean
}

const toWriteError = Effect.mapError(
  (cause: SqlError.SqlError | Schema.SchemaError) => new LearningContentWriteError({ cause }),
)

export const KnowledgeCheckDraftRepositoryLive = Layer.effect(
  KnowledgeCheckDraftRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    const insertOptions = Effect.fnUntraced(function* (
      revisionId: OralKnowledgeCheckRevisionId,
      options: KnowledgeCheckDraftContent['options'],
    ) {
      const rows: ReadonlyArray<OptionInsert> = options.map((option, index) => ({
        knowledgeCheckRevisionId: revisionId,
        optionPosition: index + 1,
        text: option.text,
        isCorrect: option.isCorrect,
      }))

      if (Arr.isReadonlyArrayNonEmpty(rows)) {
        yield* sql`INSERT INTO oral_knowledge_check_options ${sql.insert(rows)}`
      }
    })

    return KnowledgeCheckDraftRepository.of({
      lockCheck: Effect.fn('KnowledgeCheckDraftRepository.lockCheck')(function* (
        questionId,
        checkId,
      ) {
        yield* sql`SELECT id FROM oral_knowledge_checks WHERE id=${checkId} FOR UPDATE`

        const rows =
          yield* sql`SELECT k.current_revision_id,current.published_at IS NOT NULL AS published,current.withdrawn_at IS NOT NULL AS withdrawn,
 (basis.substantive_revision_id<>oral.substantive_revision_id) IS TRUE AS outdated,
 draft.id AS draft_revision_id,draft.draft_version
 FROM oral_knowledge_checks k
 JOIN oral_questions q ON q.id=k.question_id
 JOIN oral_revisions oral ON oral.id=q.current_revision_id
 JOIN oral_knowledge_check_revisions current ON current.id=k.current_revision_id
 JOIN oral_revisions basis ON basis.id=current.oral_revision_id
 LEFT JOIN oral_knowledge_check_revisions draft ON draft.knowledge_check_id=k.id AND draft.published_at IS NULL
 WHERE k.id=${checkId} AND k.question_id=${questionId} LIMIT 1`

        const [check] = yield* Schema.decodeUnknownEffect(EditableCheckRows)(rows)

        return Option.map(Option.fromUndefinedOr(check), row => ({
          id: checkId,
          currentRevisionId: row.currentRevisionId,
          published: row.published,
          withdrawn: row.withdrawn,
          outdated: row.outdated,
          draft: Option.all({ revisionId: row.draftRevisionId, version: row.draftVersion }),
        }))
      }, toWriteError),
      createCheck: Effect.fn('KnowledgeCheckDraftRepository.createCheck')(function* ({
        questionId,
        oralRevisionId,
        authorId,
        content,
      }) {
        const [{ id: checkId }] = yield* Schema.decodeUnknownEffect(CreatedCheck)(
          yield* sql`INSERT INTO oral_knowledge_checks (question_id) VALUES (${questionId}) RETURNING id`,
        )

        const explanation = JSON.stringify(content.explanation)

        const [draft] = yield* Schema.decodeUnknownEffect(CreatedDraft)(
          yield* sql`INSERT INTO oral_knowledge_check_revisions (knowledge_check_id,question_id,oral_revision_id,format,prompt,explanation,author_id,origin)
 VALUES (${checkId},${questionId},${oralRevisionId},${content.format},${content.prompt},${explanation}::jsonb,${authorId},${manualQuestionOrigin})
 RETURNING id AS revision_id,draft_version AS version`,
        )

        yield* insertOptions(draft.revisionId, content.options)
        yield* sql`UPDATE oral_knowledge_checks SET current_revision_id=${draft.revisionId} WHERE id=${checkId}`

        return { questionId, checkId, ...draft }
      }, toWriteError),
      publishableContent: Effect.fn('KnowledgeCheckDraftRepository.publishableContent')(function* (
        revisionId,
      ) {
        const rows =
          yield* sql`SELECT format,explanation FROM oral_knowledge_check_revisions WHERE id=${revisionId} AND published_at IS NULL LIMIT 1`

        const [revision] = yield* Schema.decodeUnknownEffect(PublishableRows)(rows)

        if (!revision) {
          return Option.none()
        }

        const options = yield* Schema.decodeUnknownEffect(OptionRows)(
          yield* sql`SELECT text,is_correct FROM oral_knowledge_check_options WHERE knowledge_check_revision_id=${revisionId} ORDER BY option_position`,
        )

        return Option.some({ ...revision, options })
      }, toWriteError),
      copyRevision: Effect.fn('KnowledgeCheckDraftRepository.copyRevision')(function* ({
        checkId,
        sourceRevisionId,
        oralRevisionId,
        authorId,
      }) {
        const [draft] = yield* Schema.decodeUnknownEffect(CreatedDraft)(
          yield* sql`INSERT INTO oral_knowledge_check_revisions (knowledge_check_id,question_id,oral_revision_id,format,prompt,explanation,author_id,origin)
 SELECT knowledge_check_id,question_id,${oralRevisionId},format,prompt,explanation,${authorId},origin
 FROM oral_knowledge_check_revisions WHERE id=${sourceRevisionId} AND knowledge_check_id=${checkId}
 RETURNING id AS revision_id,draft_version AS version`,
        )

        yield* sql`INSERT INTO oral_knowledge_check_options (knowledge_check_revision_id,option_position,text,is_correct)
 SELECT ${draft.revisionId},option_position,text,is_correct
 FROM oral_knowledge_check_options WHERE knowledge_check_revision_id=${sourceRevisionId}`

        return draft
      }, toWriteError),
      saveDraft: Effect.fn('KnowledgeCheckDraftRepository.saveDraft')(function* ({
        revisionId,
        oralRevisionId,
        content,
      }) {
        const explanation = JSON.stringify(content.explanation)

        const [{ version }] = yield* Schema.decodeUnknownEffect(SavedDraft)(
          yield* sql`UPDATE oral_knowledge_check_revisions SET oral_revision_id=${oralRevisionId},format=${content.format},
 prompt=${content.prompt},explanation=${explanation}::jsonb,draft_version=draft_version+1
 WHERE id=${revisionId} AND published_at IS NULL RETURNING draft_version AS version`,
        )

        yield* sql`DELETE FROM oral_knowledge_check_options WHERE knowledge_check_revision_id=${revisionId}`
        yield* insertOptions(revisionId, content.options)

        return version
      }, toWriteError),
      discardDraft: Effect.fn('KnowledgeCheckDraftRepository.discardDraft')(function* (revisionId) {
        yield* sql`DELETE FROM oral_knowledge_check_revisions WHERE id=${revisionId} AND published_at IS NULL`
      }, toWriteError),
      removeUnpublishedCheck: Effect.fn('KnowledgeCheckDraftRepository.removeUnpublishedCheck')(
        function* (checkId) {
          yield* sql`UPDATE oral_knowledge_checks SET current_revision_id=NULL WHERE id=${checkId}`
          yield* sql`DELETE FROM oral_knowledge_check_revisions WHERE knowledge_check_id=${checkId}`
          yield* sql`DELETE FROM oral_knowledge_checks WHERE id=${checkId}`
        },
        toWriteError,
      ),
      withdrawRevision: Effect.fn('KnowledgeCheckDraftRepository.withdrawRevision')(function* ({
        revisionId,
        reason,
      }) {
        yield* sql`UPDATE oral_knowledge_check_revisions SET withdrawn_at=clock_timestamp(),withdrawal_reason=${reason} WHERE id=${revisionId}`
      }, toWriteError),
      publishDraft: Effect.fn('KnowledgeCheckDraftRepository.publishDraft')(function* ({
        checkId,
        revisionId,
        oralRevisionId,
      }) {
        yield* sql`UPDATE oral_knowledge_check_revisions SET oral_revision_id=${oralRevisionId},published_at=clock_timestamp()
 WHERE id=${revisionId} AND published_at IS NULL`
        yield* sql`UPDATE oral_knowledge_checks SET current_revision_id=${revisionId} WHERE id=${checkId}`
      }, toWriteError),
    })
  }),
)
