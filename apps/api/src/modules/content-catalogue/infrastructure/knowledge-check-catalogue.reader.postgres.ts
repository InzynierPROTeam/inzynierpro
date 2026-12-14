import { descendingSort } from '@inzpro/domain/common/pagination'
import type { OralKnowledgeCheckId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { knowledgeCheckRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { draftQuestionFilter } from '@inzpro/domain/modules/learning-content/question-draft'
import { Array as Arr, Effect, Layer, Option, Schema } from 'effect'
import { SqlClient } from 'effect/sql'
import { makeOffsetPaginator, mapOffsetPage } from '~api/lib/offset-pagination.js'

import {
  type KnowledgeCheckCatalogueFilter,
  KnowledgeCheckCatalogueReader,
} from '../application/knowledge-check-catalogue.reader.js'
import {
  KnowledgeCheckHead,
  KnowledgeCheckOptionRow,
  KnowledgeCheckRevisionHead,
  KnowledgeCheckSummary,
  type KnowledgeCheckRevision,
} from '../domain/knowledge-check-catalogue.model.js'
import { catalogueFragments, toReadError } from './catalogue-fragments.reader.postgres.js'

export const KnowledgeCheckCatalogueReaderLive = Layer.effect(
  KnowledgeCheckCatalogueReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    const {
      linkedWork,
      state,
      knowledgeCheckReapprovalSource,
      knowledgeCheckNeedsReapproval,
      openWorkItemConditions,
      onOralPathConditions,
    } = catalogueFragments(sql)

    const catalogue = sql`(SELECT k.id AS check_id,k.question_id,c.id AS category_id,c.name AS category_name,
 current.format,current.prompt,${state} AS state,
 EXISTS(SELECT 1 FROM oral_knowledge_check_revisions r WHERE r.knowledge_check_id=k.id AND r.published_at IS NULL) AS has_draft,
 ${knowledgeCheckNeedsReapproval} AS to_reapprove,
 (SELECT count(*)::int FROM ${linkedWork(knowledgeCheckRevision)} AS linked JOIN work_items w ON w.id=linked.item_id WHERE linked.question_id=k.id AND w.status IN ('open','in_progress')) AS open_work_item_count,
 greatest(k.updated_at,(SELECT max(r.updated_at) FROM oral_knowledge_check_revisions r WHERE r.knowledge_check_id=k.id)) AS updated_at
 FROM ${knowledgeCheckReapprovalSource}
 JOIN oral_question_categories c ON c.id=q.category_id) AS catalogue`

    const catalogueConditions = (filter: KnowledgeCheckCatalogueFilter) => {
      const search = filter.search?.trim()

      return sql.and([
        sql`true`,
        ...(filter.state
          ? [filter.state === draftQuestionFilter ? sql`has_draft` : sql`state=${filter.state}`]
          : []),
        ...(filter.reapproval ? [sql`to_reapprove`] : []),
        ...openWorkItemConditions(filter.openWorkItems),
        ...(filter.categoryId ? [sql`category_id=${filter.categoryId}`] : []),
        ...onOralPathConditions(filter.pathId),
        ...(search
          ? [
              sql`(strpos(lower(prompt),lower(${search}))>0 OR check_id::text=lower(${search}) OR question_id::text=lower(${search}))`,
            ]
          : []),
      ])
    }

    const paginateChecks = makeOffsetPaginator(sql, {
      columns: { updatedAt: sql`updated_at` },
      defaultColumn: 'updatedAt',
      defaultDirection: descendingSort,
      uniqueColumn: sql`check_id`,
    })

    const paginateQuestionChecks = makeOffsetPaginator(sql, {
      columns: { createdAt: sql`k.created_at` },
      defaultColumn: 'createdAt',
      uniqueColumn: sql`k.id`,
    })

    const revisionsOf = Effect.fnUntraced(function* (
      checkIds: ReadonlyArray<OralKnowledgeCheckId>,
    ) {
      if (!Arr.isReadonlyArrayNonEmpty(checkIds)) {
        return []
      }

      const heads = yield* Schema.decodeUnknownEffect(Schema.Array(KnowledgeCheckRevisionHead))(
        yield* sql`SELECT r.knowledge_check_id AS check_id,r.id AS revision_id,r.published_at IS NOT NULL AS published,
 r.draft_version AS version,r.format,r.prompt,r.explanation,r.withdrawn_at,r.withdrawal_reason
 FROM oral_knowledge_check_revisions r
 JOIN oral_knowledge_checks k ON k.id=r.knowledge_check_id
 WHERE k.id IN ${sql.in(checkIds)} AND (r.published_at IS NULL OR r.id=k.current_revision_id)`,
      )

      const revisionIds = heads.map(head => head.revisionId)

      const options = Arr.isReadonlyArrayNonEmpty(revisionIds)
        ? yield* Schema.decodeUnknownEffect(Schema.Array(KnowledgeCheckOptionRow))(
            yield* sql`SELECT knowledge_check_revision_id AS revision_id,id,text,is_correct
 FROM oral_knowledge_check_options
 WHERE knowledge_check_revision_id IN ${sql.in(revisionIds)}
 ORDER BY option_position`,
          )
        : []

      return heads.map((head): KnowledgeCheckRevision => ({
        ...head,
        options: options
          .filter(option => option.revisionId === head.revisionId)
          .map(({ id, text, isCorrect }) => ({ id, text, isCorrect })),
      }))
    })

    return KnowledgeCheckCatalogueReader.of({
      checks: Effect.fn('KnowledgeCheckCatalogueReader.checks')(function* (filter) {
        const where = catalogueConditions(filter)

        return yield* paginateChecks(filter, {
          count: sql`SELECT count(*)::int AS total FROM ${catalogue} WHERE ${where}`,
          select: ({ orderBy, limit, offset }) =>
            sql`SELECT * FROM ${catalogue} WHERE ${where} ORDER BY ${orderBy} LIMIT ${limit} OFFSET ${offset}`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(KnowledgeCheckSummary))),
            ),
        })
      }, toReadError),
      questionChecks: Effect.fn('KnowledgeCheckCatalogueReader.questionChecks')(function* (
        questionId,
        page,
      ) {
        const checks = yield* paginateQuestionChecks(page, {
          count: sql`SELECT count(*)::int AS total FROM oral_knowledge_checks WHERE question_id=${questionId}`,
          select: ({ orderBy, limit, offset }) =>
            sql`SELECT k.id AS check_id,${knowledgeCheckNeedsReapproval} AS to_reapprove
 FROM ${knowledgeCheckReapprovalSource}
 WHERE k.question_id=${questionId} ORDER BY ${orderBy} LIMIT ${limit} OFFSET ${offset}`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(KnowledgeCheckHead))),
            ),
        })

        const revisions = yield* revisionsOf(checks.data.map(check => check.checkId))

        return mapOffsetPage(checks, check => {
          const own = revisions.filter(revision => revision.checkId === check.checkId)

          return {
            ...check,
            published: Option.fromUndefinedOr(own.find(revision => revision.published)),
            draft: Option.fromUndefinedOr(own.find(revision => !revision.published)),
          }
        })
      }, toReadError),
    })
  }),
)
