import { descendingSort } from '@inzpro/domain/common/pagination'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { oralQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import {
  noQuestionDraft,
  unverifiedQuestionDraft,
  verifiedQuestionDraft,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { Array as Arr, Effect, Layer, Option, Schema } from 'effect'
import { SqlClient } from 'effect/sql'
import { makeOffsetPaginator, mapOffsetPage } from '~api/lib/offset-pagination.js'

import {
  type OralCatalogueFilter,
  OralCatalogueReader,
} from '../application/oral-catalogue.reader.js'
import {
  OralCatalogueCategory,
  OralChamber,
  OralQuestionHead,
  OralQuestionSummary,
  OralRegionalLink,
  OralRevisionHead,
  OralRevisionSummary,
  OralStructureChange,
} from '../domain/oral-catalogue.model.js'
import {
  AssignmentRow,
  catalogueFragments,
  pathRowFields,
  toContentPath,
  toReadError,
} from './catalogue-fragments.reader.postgres.js'

export const OralCatalogueReaderLive = Layer.effect(
  OralCatalogueReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    const {
      linkedWork,
      state,
      paginateRevisions,
      paginatePathChanges,
      revisionSummary,
      pathColumns,
      pathSource,
      revisionReferences,
      workItems,
      questionStateConditions,
    } = catalogueFragments(sql)

    const revisionSource = sql`oral_revisions r
 JOIN oral_questions q ON q.id=r.question_id
 LEFT JOIN users u ON u.id=r.author_id`

    const catalogue = sql`(SELECT q.id AS question_id,q.category_id,c.name AS category_name,q.category_position AS position,
 lag(q.id) OVER (PARTITION BY q.category_id ORDER BY q.category_position) AS previous_question_id,
 lead(q.id) OVER (PARTITION BY q.category_id ORDER BY q.category_position) AS next_question_id,
 coalesce((SELECT string_agg(value #>> '{}',' ') FROM jsonb_path_query(current.body,'strict $.doc.**.text') AS value),'') AS body,
 ${state} AS state,
 CASE WHEN draft.id IS NULL THEN ${noQuestionDraft}
 WHEN draft.verified_at IS NULL THEN ${unverifiedQuestionDraft}
 ELSE ${verifiedQuestionDraft} END AS draft_state,
 (SELECT count(*)::int FROM path_oral_questions pq WHERE pq.question_id=q.id) AS path_count,
 (SELECT count(*)::int FROM ${linkedWork(oralQuestionRevision)} AS linked JOIN work_items w ON w.id=linked.item_id WHERE linked.question_id=q.id AND w.status IN ('open','in_progress')) AS open_work_item_count,
 greatest(q.updated_at,(SELECT max(r.updated_at) FROM oral_revisions r WHERE r.question_id=q.id)) AS updated_at
 FROM oral_questions q
 JOIN oral_question_categories c ON c.id=q.category_id
 JOIN oral_revisions current ON current.id=q.current_revision_id
 LEFT JOIN oral_revisions draft ON draft.question_id=q.id AND draft.published_at IS NULL) AS catalogue`

    const catalogueConditions = (filter: OralCatalogueFilter) => {
      const search = filter.search?.trim()

      return sql.and([
        sql`true`,
        ...questionStateConditions(filter),
        ...(filter.categoryId ? [sql`category_id=${filter.categoryId}`] : []),
        ...(filter.pathId
          ? [
              sql`EXISTS(SELECT 1 FROM path_oral_questions pq WHERE pq.question_id=catalogue.question_id AND pq.qualification_path_id=${filter.pathId})`,
            ]
          : []),
        ...(search
          ? [sql`(strpos(lower(body),lower(${search}))>0 OR question_id::text=lower(${search}))`]
          : []),
      ])
    }

    const paginateQuestions = makeOffsetPaginator(sql, {
      columns: { updatedAt: sql`updated_at`, position: sql`position` },
      defaultColumn: 'updatedAt',
      defaultDirection: descendingSort,
      uniqueColumn: sql`question_id`,
    })

    const paginateNamedChoices = makeOffsetPaginator(sql, {
      columns: { name: sql`c.name` },
      defaultColumn: 'name',
      uniqueColumn: sql`c.id`,
    })

    const paginateRegionalLinks = makeOffsetPaginator(sql, {
      columns: { chamber: sql`c.name` },
      defaultColumn: 'chamber',
      uniqueColumn: sql`l.id`,
    })

    return OralCatalogueReader.of({
      questions: Effect.fn('OralCatalogueReader.questions')(function* (filter) {
        const where = catalogueConditions(filter)

        const order = filter.categoryId
          ? ({ sortBy: 'position', sortDirection: 'asc' } as const)
          : {}

        return yield* paginateQuestions(
          { ...filter, ...order },
          {
            count: sql`SELECT count(*)::int AS total FROM ${catalogue} WHERE ${where}`,
            select: ({ orderBy, limit, offset }) =>
              sql`SELECT * FROM ${catalogue} WHERE ${where} ORDER BY ${orderBy} LIMIT ${limit} OFFSET ${offset}`.pipe(
                Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(OralQuestionSummary))),
              ),
          },
        )
      }, toReadError),
      question: Effect.fn('OralCatalogueReader.question')(function* (questionId) {
        const rows =
          yield* sql`SELECT c.id AS category_id,c.name AS category_name,q.category_position AS position,${state} AS state,
 CASE WHEN current.published_at IS NOT NULL THEN current.id END AS published_revision_id,
 draft.id AS draft_revision_id,draft.draft_version,
 (SELECT count(*)::int FROM oral_knowledge_checks k
 JOIN oral_knowledge_check_revisions ck ON ck.id=k.current_revision_id AND ck.published_at IS NOT NULL
 JOIN oral_revisions basis ON basis.id=ck.oral_revision_id
 WHERE k.question_id=q.id AND current.published_at IS NOT NULL AND basis.substantive_revision_id<>current.substantive_revision_id
 ) AS knowledge_checks_to_reapprove
 FROM oral_questions q
 JOIN oral_question_categories c ON c.id=q.category_id
 JOIN oral_revisions current ON current.id=q.current_revision_id
 LEFT JOIN oral_revisions draft ON draft.question_id=q.id AND draft.published_at IS NULL
 WHERE q.id=${questionId} LIMIT 1`

        const [head] = yield* Schema.decodeUnknownEffect(Schema.Array(OralQuestionHead))(rows)

        if (!head) {
          return Option.none()
        }

        const assignments = yield* sql`SELECT ${pathColumns},pq.question_id IS NOT NULL AS assigned
 FROM ${pathSource}
 JOIN path_oral_categories pc ON pc.qualification_path_id=p.id
 LEFT JOIN path_oral_questions pq ON pq.qualification_path_id=p.id AND pq.question_id=${questionId}
 WHERE pc.category_id=${head.categoryId}
 ORDER BY p.name,p.id`.pipe(Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(AssignmentRow))))

        const paths = assignments.map(row => ({ ...toContentPath(row), assigned: row.assigned }))

        return Option.some({ ...head, questionId, paths })
      }, toReadError),
      revisions: Effect.fn('OralCatalogueReader.revisions')(function* (questionId, page) {
        return yield* paginateRevisions(page, {
          count: sql`SELECT count(*)::int AS total FROM oral_revisions WHERE question_id=${questionId}`,
          select: ({ orderBy, limit, offset }) =>
            sql`SELECT ${revisionSummary} FROM ${revisionSource} WHERE r.question_id=${questionId} ORDER BY ${orderBy} LIMIT ${limit} OFFSET ${offset}`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(OralRevisionSummary))),
            ),
        })
      }, toReadError),
      revision: Effect.fn('OralCatalogueReader.revision')(function* (questionId, revisionId) {
        const rows =
          yield* sql`SELECT ${revisionSummary},r.draft_version AS version,r.body,r.answer,r.withdrawal_reason,
 r.verified_at,(SELECT name FROM users WHERE id=r.verified_by) AS verifier_name,r.verification_reasoning AS expert_reasoning,
 stats.hard_count,stats.medium_count,stats.easy_count
 FROM ${revisionSource}
 CROSS JOIN LATERAL (
 SELECT coalesce(sum(assessment_count) FILTER (WHERE self_assessment='hard'),0)::int AS hard_count,
 coalesce(sum(assessment_count) FILTER (WHERE self_assessment='medium'),0)::int AS medium_count,
 coalesce(sum(assessment_count) FILTER (WHERE self_assessment='easy'),0)::int AS easy_count
 FROM oral_self_assessment_statistics WHERE oral_revision_id=r.id
 ) stats
 WHERE r.question_id=${questionId} AND r.id=${revisionId} LIMIT 1`

        const [head] = yield* Schema.decodeUnknownEffect(Schema.Array(OralRevisionHead))(rows)

        if (!head) {
          return Option.none()
        }

        const references = yield* revisionReferences(revisionId, 'oral_revision_id')

        return Option.some({ ...head, references })
      }, toReadError),
      structureChanges: Effect.fn('OralCatalogueReader.structureChanges')(function* (
        questionId,
        page,
      ) {
        return yield* paginatePathChanges(page, {
          count: sql`SELECT count(*)::int AS total FROM oral_question_structure_changes WHERE question_id=${questionId}`,
          select: ({ orderBy, limit, offset }) =>
            sql`SELECT c.id,c.kind,c.label,c.previous_position,c.position,c.changed_at,u.name AS actor_name
 FROM oral_question_structure_changes c LEFT JOIN users u ON u.id=c.actor_id
 WHERE c.question_id=${questionId} ORDER BY ${orderBy} LIMIT ${limit} OFFSET ${offset}`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(OralStructureChange))),
            ),
        })
      }, toReadError),
      workItems: Effect.fn('OralCatalogueReader.workItems')((questionId, page) =>
        workItems(oralQuestionRevision, questionId, page),
      ),
      regionalLinks: Effect.fn('OralCatalogueReader.regionalLinks')(function* (questionId, page) {
        return yield* paginateRegionalLinks(page, {
          count: sql`SELECT count(*)::int AS total FROM oral_question_regional_links WHERE question_id=${questionId}`,
          select: ({ orderBy, limit, offset }) =>
            sql`SELECT l.id,l.district_chamber_id,c.name AS chamber_name,l.recalled_question_set_id AS recalled_set_id,l.source_kind
 FROM oral_question_regional_links l JOIN district_chambers c ON c.id=l.district_chamber_id
 WHERE l.question_id=${questionId} ORDER BY ${orderBy} LIMIT ${limit} OFFSET ${offset}`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(OralRegionalLink))),
            ),
        })
      }, toReadError),
      chambers: Effect.fn('OralCatalogueReader.chambers')(function* (filter) {
        const search = filter.search?.trim()

        const where = sql.and([
          search ? sql`strpos(lower(c.name),lower(${search}))>0` : sql`true`,
          filter.id ? sql`c.id=${filter.id}` : sql`true`,
        ])

        return yield* paginateNamedChoices(filter, {
          count: sql`SELECT count(*)::int AS total FROM district_chambers c WHERE ${where}`,
          select: ({ orderBy, limit, offset }) =>
            sql`SELECT c.id,c.name FROM district_chambers c WHERE ${where} ORDER BY ${orderBy} LIMIT ${limit} OFFSET ${offset}`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(OralChamber))),
            ),
        })
      }, toReadError),
      categories: Effect.fn('OralCatalogueReader.categories')(function* (filter) {
        const search = filter.search?.trim()

        const where = sql.and([
          search ? sql`strpos(lower(c.name),lower(${search}))>0` : sql`true`,
          filter.id ? sql`c.id=${filter.id}` : sql`true`,
        ])

        const categories = yield* paginateNamedChoices(filter, {
          count: sql`SELECT count(*)::int AS total FROM oral_question_categories c WHERE ${where}`,
          select: ({ orderBy, limit, offset }) =>
            sql`SELECT c.id,c.name FROM oral_question_categories c WHERE ${where} ORDER BY ${orderBy} LIMIT ${limit} OFFSET ${offset}`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(OralCatalogueCategory))),
            ),
        })

        const categoryIds = categories.data.map(category => category.id)

        const paths = Arr.isReadonlyArrayNonEmpty(categoryIds)
          ? yield* sql`SELECT pc.category_id,${pathColumns} FROM ${pathSource}
 JOIN path_oral_categories pc ON pc.qualification_path_id=p.id
 WHERE pc.category_id IN ${sql.in(categoryIds)}
 ORDER BY p.name,p.id`.pipe(
              Effect.flatMap(
                Schema.decodeUnknownEffect(
                  Schema.Array(
                    Schema.Struct({
                      ...pathRowFields,
                      categoryId: OralQuestionCategoryId,
                    }),
                  ),
                ),
              ),
            )
          : []

        return mapOffsetPage(categories, category => ({
          ...category,
          paths: paths.filter(path => path.categoryId === category.id).map(toContentPath),
        }))
      }, toReadError),
    })
  }),
)
