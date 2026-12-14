import {
  OralCategoryPosition,
  OralRevisionId,
  OralQuestionId,
  moveBefore,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import {
  QuestionDraftVersion,
  manualQuestionOrigin,
} from '@inzpro/domain/modules/learning-content/question-draft'
import {
  cosmeticChange,
  initialRevision,
} from '@inzpro/domain/modules/learning-content/question-revision'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { AnyRichContent } from '@inzpro/rich-content/rich-content'
import { DateTime, Effect, Layer, Option, Schema } from 'effect'
import { SqlClient, type SqlError } from 'effect/sql'
import { LearningContentWriteError } from '~api/modules/learning-content/application/errors.js'
import { OralDraftRepository } from '~api/modules/learning-content/application/oral-draft.repository.js'

import { questionDraftReferences } from './question-draft-references.repository.postgres.js'

const EditableQuestionRows = Schema.Array(
  Schema.Struct({
    categoryId: OralQuestionCategoryId,
    position: OralCategoryPosition,
    currentRevisionId: OralRevisionId,
    published: Schema.Boolean,
    withdrawn: Schema.Boolean,
    draftRevisionId: Schema.OptionFromNullOr(OralRevisionId),
    draftVersion: Schema.OptionFromNullOr(QuestionDraftVersion),
    draftVerified: Schema.Boolean,
  }),
)

const PathRows = Schema.Array(Schema.Struct({ pathId: QualificationPathId }))
const ChamberNames = Schema.Array(Schema.Struct({ name: Schema.NonEmptyString }))

const MovedQuestions = Schema.Array(
  Schema.Struct({
    id: OralQuestionId,
    previousPosition: OralCategoryPosition,
    position: OralCategoryPosition,
  }),
)

const CreatedQuestion = Schema.Tuple([Schema.Struct({ id: OralQuestionId })])

const CreatedDraft = Schema.Tuple([
  Schema.Struct({ revisionId: OralRevisionId, version: QuestionDraftVersion }),
])

const SavedDraft = Schema.Tuple([Schema.Struct({ version: QuestionDraftVersion })])

const writeFailure = (cause: SqlError.SqlError | Schema.SchemaError) =>
  new LearningContentWriteError({ cause })

const toWriteError = Effect.mapError(writeFailure)

export const OralDraftRepositoryLive = Layer.effect(
  OralDraftRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    const references = questionDraftReferences(sql, 'oral_revision_id')

    const deleteRevision = Effect.fnUntraced(function* (revisionId: OralRevisionId) {
      yield* sql`DELETE FROM question_references WHERE oral_revision_id=${revisionId}`
      yield* sql`DELETE FROM oral_revisions WHERE id=${revisionId} AND published_at IS NULL`
    })

    return OralDraftRepository.of({
      lockQuestion: Effect.fn('OralDraftRepository.lockQuestion')(function* (questionId) {
        yield* sql`SELECT id FROM oral_questions WHERE id=${questionId} FOR UPDATE`

        const rows =
          yield* sql`SELECT q.category_id,q.category_position AS position,q.current_revision_id,current.published_at IS NOT NULL AS published,current.withdrawn_at IS NOT NULL AS withdrawn,
 draft.id AS draft_revision_id,draft.draft_version,draft.verified_at IS NOT NULL AS draft_verified
 FROM oral_questions q
 JOIN oral_revisions current ON current.id=q.current_revision_id
 LEFT JOIN oral_revisions draft ON draft.question_id=q.id AND draft.published_at IS NULL
 WHERE q.id=${questionId} LIMIT 1`

        const [question] = yield* Schema.decodeUnknownEffect(EditableQuestionRows)(rows)

        return Option.map(Option.fromUndefinedOr(question), row => ({
          id: questionId,
          categoryId: row.categoryId,
          position: row.position,
          currentRevisionId: row.currentRevisionId,
          published: row.published,
          withdrawn: row.withdrawn,
          draft: Option.map(
            Option.all({ revisionId: row.draftRevisionId, version: row.draftVersion }),
            draft => ({ ...draft, verified: row.draftVerified }),
          ),
        }))
      }, toWriteError),
      lockQuestionCategory: Effect.fn('OralDraftRepository.lockQuestionCategory')(function* (
        questionId,
      ) {
        const rows =
          yield* sql`SELECT c.id FROM oral_question_categories c JOIN oral_questions q ON q.category_id=c.id
 WHERE q.id=${questionId} LIMIT 1 FOR UPDATE OF c`

        return rows.length > 0
      }, toWriteError),
      publishableContent: Effect.fn('OralDraftRepository.publishableContent')(function* (
        revisionId,
      ) {
        const rows =
          yield* sql`SELECT body,answer FROM oral_revisions WHERE id=${revisionId} AND published_at IS NULL LIMIT 1`

        const [content] = yield* Schema.decodeUnknownEffect(
          Schema.Array(
            Schema.Struct({
              body: AnyRichContent,
              answer: AnyRichContent,
            }),
          ),
        )(rows)

        return Option.fromUndefinedOr(content)
      }, toWriteError),
      isWithdrawableRevision: Effect.fn('OralDraftRepository.isWithdrawableRevision')(function* (
        questionId,
        revisionId,
      ) {
        const rows = yield* sql`SELECT 1 FROM oral_revisions
 WHERE id=${revisionId} AND question_id=${questionId} AND published_at IS NOT NULL AND withdrawn_at IS NULL LIMIT 1`

        return rows.length > 0
      }, toWriteError),
      lockCategory: Effect.fn('OralDraftRepository.lockCategory')(function* (categoryId) {
        const rows =
          yield* sql`SELECT id FROM oral_question_categories WHERE id=${categoryId} FOR UPDATE`

        return rows.length > 0
      }, toWriteError),
      pathIdsWithCategory: Effect.fn('OralDraftRepository.pathIdsWithCategory')(function* (
        categoryId,
      ) {
        const rows =
          yield* sql`SELECT qualification_path_id AS path_id FROM path_oral_categories WHERE category_id=${categoryId}`

        const decoded = yield* Schema.decodeUnknownEffect(PathRows)(rows)

        return decoded.map(row => row.pathId)
      }, toWriteError),
      assignedPathIds: Effect.fn('OralDraftRepository.assignedPathIds')(function* (questionId) {
        const rows =
          yield* sql`SELECT qualification_path_id AS path_id FROM path_oral_questions WHERE question_id=${questionId}`

        const decoded = yield* Schema.decodeUnknownEffect(PathRows)(rows)

        return decoded.map(row => row.pathId)
      }, toWriteError),
      createQuestion: Effect.fn('OralDraftRepository.createQuestion')(function* ({
        categoryId,
        authorId,
        content,
      }) {
        const [{ id: questionId }] = yield* Schema.decodeUnknownEffect(CreatedQuestion)(
          yield* sql`INSERT INTO oral_questions (category_id,category_position)
 SELECT ${categoryId},coalesce(max(category_position),0)+1 FROM oral_questions WHERE category_id=${categoryId} RETURNING id`,
        )

        const body = JSON.stringify(content.body)
        const answer = JSON.stringify(content.answer)

        const [draft] = yield* Schema.decodeUnknownEffect(CreatedDraft)(
          yield* sql`WITH revision AS (SELECT uuidv7() AS id)
 INSERT INTO oral_revisions (id,question_id,body,answer,change_kind,substantive_revision_id,author_id,origin)
 SELECT revision.id,${questionId},${body}::jsonb,${answer}::jsonb,${initialRevision},revision.id,${authorId},${manualQuestionOrigin} FROM revision
 RETURNING id AS revision_id,draft_version AS version`,
        )

        yield* references.insertReferences(draft.revisionId, content.references)
        yield* sql`UPDATE oral_questions SET current_revision_id=${draft.revisionId} WHERE id=${questionId}`

        return { questionId, ...draft }
      }, toWriteError),
      copyRevisionToDraft: Effect.fn('OralDraftRepository.copyRevisionToDraft')(function* ({
        questionId,
        sourceRevisionId,
        authorId,
      }) {
        const [draft] = yield* Schema.decodeUnknownEffect(CreatedDraft)(
          yield* sql`WITH revision AS (SELECT uuidv7() AS id)
 INSERT INTO oral_revisions (id,question_id,body,answer,author_id,origin,change_kind,substantive_revision_id)
 SELECT revision.id,question_id,body,answer,${authorId},${manualQuestionOrigin},${initialRevision},revision.id FROM oral_revisions CROSS JOIN revision WHERE oral_revisions.id=${sourceRevisionId}
 RETURNING id AS revision_id,draft_version AS version`,
        )

        yield* sql`INSERT INTO question_references (oral_revision_id,position,document_id,address,pdf_page,kind,is_critical)
 SELECT ${draft.revisionId},position,document_id,address,pdf_page,kind,is_critical FROM question_references WHERE oral_revision_id=${sourceRevisionId}`

        return { questionId, ...draft }
      }, toWriteError),
      saveDraft: Effect.fn('OralDraftRepository.saveDraft')(function* (revisionId, content) {
        const body = JSON.stringify(content.body)
        const answer = JSON.stringify(content.answer)

        const [{ version }] = yield* Schema.decodeUnknownEffect(SavedDraft)(
          yield* sql`UPDATE oral_revisions SET body=${body}::jsonb,answer=${answer}::jsonb,draft_version=draft_version+1,
 verified_at=NULL,verified_by=NULL,verification_reasoning=NULL
 WHERE id=${revisionId} AND published_at IS NULL RETURNING draft_version AS version`,
        )

        yield* sql`DELETE FROM question_references WHERE oral_revision_id=${revisionId}`
        yield* references.insertReferences(revisionId, content.references)

        return version
      }, toWriteError),
      essentialReferences: Effect.fn('OralDraftRepository.essentialReferences')(revisionId =>
        references.essentialReferences(revisionId).pipe(toWriteError),
      ),
      recordReferenceVerification: Effect.fn('OralDraftRepository.recordReferenceVerification')(
        (revisionId, verification) =>
          references.recordReferenceVerification(revisionId, verification).pipe(toWriteError),
      ),
      recordVerification: Effect.fn('OralDraftRepository.recordVerification')(function* (
        revisionId,
        { verifierId, verifiedAt, expertReasoning },
      ) {
        const verifiedTime = DateTime.formatIso(verifiedAt)
        const reasoning = Option.getOrNull(expertReasoning)

        yield* sql`UPDATE oral_revisions SET verified_at=${verifiedTime},verified_by=${verifierId},verification_reasoning=${reasoning}
 WHERE id=${revisionId} AND published_at IS NULL`
      }, toWriteError),
      publishDraft: Effect.fn('OralDraftRepository.publishDraft')(function* ({
        questionId,
        revisionId,
        changeKind,
      }) {
        yield* sql`UPDATE oral_revisions r SET change_kind=${changeKind},published_at=clock_timestamp(),
 substantive_revision_id=CASE WHEN ${changeKind}::text=${cosmeticChange}
 THEN (SELECT current.substantive_revision_id FROM oral_questions q JOIN oral_revisions current ON current.id=q.current_revision_id WHERE q.id=r.question_id)
 ELSE r.id END
 WHERE r.id=${revisionId} AND r.published_at IS NULL`
        yield* sql`UPDATE oral_questions SET current_revision_id=${revisionId} WHERE id=${questionId}`
      }, toWriteError),
      discardDraft: Effect.fn('OralDraftRepository.discardDraft')(function* (revisionId) {
        yield* deleteRevision(revisionId)
      }, toWriteError),
      removeUnpublishedQuestion: Effect.fn('OralDraftRepository.removeUnpublishedQuestion')(
        function* (questionId) {
          const rows =
            yield* sql`SELECT id AS revision_id,draft_version AS version FROM oral_revisions WHERE question_id=${questionId} AND published_at IS NULL LIMIT 1`

          const [draft] = yield* Schema.decodeUnknownEffect(CreatedDraft)(rows)

          yield* sql`UPDATE oral_questions SET current_revision_id=NULL WHERE id=${questionId}`
          yield* sql`DELETE FROM path_oral_questions WHERE question_id=${questionId}`
          yield* sql`DELETE FROM oral_question_regional_links WHERE question_id=${questionId}`
          yield* deleteRevision(draft.revisionId)
          yield* sql`DELETE FROM oral_questions WHERE id=${questionId}`
        },
        toWriteError,
      ),
      pathNames: Effect.fn('OralDraftRepository.pathNames')(function* (pathIds) {
        if (pathIds.length === 0) {
          return []
        }

        const rows =
          yield* sql`SELECT id AS path_id,name FROM qualification_paths WHERE id=ANY(${pathIds}::uuid[])`

        return yield* Schema.decodeUnknownEffect(
          Schema.Array(Schema.Struct({ pathId: QualificationPathId, name: Schema.NonEmptyString })),
        )(rows)
      }, toWriteError),
      assignPaths: Effect.fn('OralDraftRepository.assignPaths')(function* (
        questionId,
        categoryId,
        pathIds,
      ) {
        for (const pathId of pathIds) {
          yield* sql`INSERT INTO path_oral_questions (qualification_path_id,category_id,question_id) VALUES (${pathId},${categoryId},${questionId})`
        }
      }, toWriteError),
      unassignPaths: Effect.fn('OralDraftRepository.unassignPaths')(function* (
        questionId,
        pathIds,
      ) {
        for (const pathId of pathIds) {
          yield* sql`DELETE FROM path_oral_questions WHERE question_id=${questionId} AND qualification_path_id=${pathId}`
        }
      }, toWriteError),
      moveQuestion: Effect.fn('OralDraftRepository.moveQuestion')(function* (
        question,
        neighborPosition,
        direction,
      ) {
        const { id, categoryId, position } = question

        const destination =
          direction === moveBefore
            ? neighborPosition - Number(position < neighborPosition)
            : neighborPosition + Number(position > neighborPosition)

        if (destination === position) {
          return []
        }

        const from = Math.min(position, destination)
        const to = Math.max(position, destination)
        const shift = position < destination ? -1 : 1

        const rows = yield* sql`WITH affected AS (
 SELECT id,category_position AS previous_position
 FROM oral_questions WHERE category_id=${categoryId} AND category_position BETWEEN ${from} AND ${to}
 )
 UPDATE oral_questions q SET category_position=CASE WHEN q.id=${id} THEN ${destination} ELSE affected.previous_position+${shift} END
 FROM affected WHERE q.id=affected.id
 RETURNING q.id,affected.previous_position,q.category_position AS position`

        return yield* Schema.decodeUnknownEffect(MovedQuestions)(rows)
      }, toWriteError),
      regionalLinkContext: Effect.fn('OralDraftRepository.regionalLinkContext')(function* (link) {
        const { questionId, districtChamberId } = link
        const recalledSetId = Option.getOrNull(link.recalledSetId)
        const sourceKind = Option.getOrNull(link.sourceKind)

        const rows = yield* sql`SELECT c.name AS chamber_name,
 (${recalledSetId}::uuid IS NULL OR EXISTS (
   SELECT 1 FROM recalled_question_sets s WHERE s.id=${recalledSetId} AND s.district_chamber_id=c.id AND s.exam_part='oral'
 )) AS valid_source,
 EXISTS (SELECT 1 FROM oral_question_regional_links l
 WHERE l.question_id=${questionId} AND l.district_chamber_id=c.id
   AND l.recalled_question_set_id IS NOT DISTINCT FROM ${recalledSetId}::uuid
   AND l.source_kind IS NOT DISTINCT FROM ${sourceKind}::text
 ) AS already_linked
 FROM district_chambers c WHERE c.id=${districtChamberId} LIMIT 1`

        const [context] = yield* Schema.decodeUnknownEffect(
          Schema.Array(
            Schema.Struct({
              chamberName: Schema.NonEmptyString,
              validSource: Schema.Boolean,
              alreadyLinked: Schema.Boolean,
            }),
          ),
        )(rows)

        return Option.fromUndefinedOr(context)
      }, toWriteError),
      addRegionalLink: Effect.fn('OralDraftRepository.addRegionalLink')(function* (
        link,
        recordedAt,
      ) {
        const recalledSetId = Option.getOrNull(link.recalledSetId)
        const sourceKind = Option.getOrNull(link.sourceKind)
        const time = DateTime.formatIso(recordedAt)

        yield* sql`INSERT INTO oral_question_regional_links (question_id,district_chamber_id,source_kind,recalled_question_set_id,recorded_at)
 VALUES (${link.questionId},${link.districtChamberId},${sourceKind},${recalledSetId},${time})`
      }, toWriteError),
      removeRegionalLink: Effect.fn('OralDraftRepository.removeRegionalLink')(function* (
        questionId,
        linkId,
      ) {
        const rows = yield* sql`DELETE FROM oral_question_regional_links l USING district_chambers c
 WHERE l.id=${linkId} AND l.question_id=${questionId} AND c.id=l.district_chamber_id RETURNING c.name`

        const [chamber] = yield* Schema.decodeUnknownEffect(ChamberNames)(rows)

        return Option.map(Option.fromUndefinedOr(chamber), value => value.name)
      }, toWriteError),
      recordStructureChange: Effect.fn('OralDraftRepository.recordStructureChange')(function* (
        change,
      ) {
        const changedAt = DateTime.formatIso(change.changedAt)
        const label = change.label ?? null
        const previousPosition = change.previousPosition ?? null
        const position = change.position ?? null
        yield* sql`INSERT INTO oral_question_structure_changes (question_id,actor_id,changed_at,kind,label,previous_position,position)
 VALUES (${change.questionId},${change.actorId},${changedAt},${change.kind},${label},${previousPosition},${position})`
      }, toWriteError),
    })
  }),
)
