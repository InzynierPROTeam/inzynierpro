import { Uuid } from '@inzpro/domain/common/id'
import { descendingSort } from '@inzpro/domain/common/pagination'
import {
  CandidateKind,
  CandidateStatus,
  CandidateOrigin,
} from '@inzpro/domain/modules/candidates/candidate'
import { OralCategoryKind } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { workItems, oralCategoryApprovals } from '~backend/database/tables/editorial-work.js'
import {
  questionCandidates as c,
  candidateBatches as b,
  candidateEvents as e,
  candidateLinks as l,
  candidateImages as i,
  candidateCatalogueTargets as t,
} from '~backend/database/tables/editorial-work.js'
import {
  questionRevisions as w,
  oralRevisions as r,
} from '~backend/database/tables/learning-content.js'
import {
  qualificationPaths as p,
  specializations as s,
  qualificationKinds as k,
  qualificationScopes as scope,
} from '~backend/database/tables/qualifications.js'
import { offsetQuery } from '~backend/runtime/database/OffsetPagination.js'
import * as Table from '~backend/runtime/database/Table.js'

import { CategoryReview, CategoryMappings } from '../../domain/CategoryReview.js'
import { EditorialFilters } from '../../domain/ClaimFilters.js'

export const reports = Table.expression(
  Schema.Int,
)`COALESCE((${c.metadata}#>>'{statistics,independentReports}')::bigint,0)`

export const candidateScope = (
  sql: SqlClient.SqlClient,
  filters: typeof EditorialFilters.Encoded,
) => sql`
          ${filters.documentId ? sql`AND EXISTS (SELECT 1 FROM ${t} WHERE ${t.candidateId}=${c.id} AND ${t.documentId}=${filters.documentId})` : sql``}
          ${filters.categoryId ? sql`AND EXISTS (SELECT 1 FROM ${t} WHERE ${t.candidateId}=${c.id} AND ${t.categoryId}=${filters.categoryId})` : sql``}
          ${filters.subcategoryId ? sql`AND EXISTS (SELECT 1 FROM ${t} WHERE ${t.candidateId}=${c.id} AND ${t.subcategoryId}=${filters.subcategoryId})` : sql``}
          ${
            filters.path || filters.specialty
              ? sql`AND (
            EXISTS (
              SELECT 1 FROM ${p}
              JOIN ${s} ON ${s.id}=${p.specializationId}
              JOIN ${k} ON ${k.id}=${p.qualificationKindId}
              JOIN ${scope} ON ${scope.id}=${p.qualificationScopeId}
              WHERE (${c.metadata}->>'qualificationPathId'=${p.id}::text
                OR EXISTS (
                  SELECT 1 FROM jsonb_array_elements_text(${c.metadata}#>'{classification,paths}') AS imported(path_code)
                  WHERE split_part(imported.path_code,'/',2)=${s.code}
                    AND split_part(imported.path_code,'/',3)=${k.code}
                    AND split_part(imported.path_code,'/',4)=${scope.code}
                ))
              ${filters.path ? sql`AND ${p.id}::text=${filters.path}` : sql``}
              ${filters.specialty ? sql`AND ${s.code}=${filters.specialty}` : sql``}
            )
            OR EXISTS (
              SELECT 1 FROM jsonb_array_elements_text(${c.metadata}#>'{classification,paths}') AS imported(path_code)
              WHERE TRUE
              ${filters.path ? sql`AND imported.path_code=${filters.path}` : sql``}
              ${filters.specialty ? sql`AND split_part(imported.path_code,'/',2)=${filters.specialty}` : sql``}
            )
          )`
              : sql``
          }
          ${filters.importance ? sql`AND ${c.metadata}#>>'{assessment,usefulness}'=${filters.importance}` : sql``}
          ${filters.popularity ? sql`AND CASE WHEN ${reports}=0 THEN 'unobserved' WHEN ${reports}=1 THEN 'single' WHEN ${reports}<5 THEN 'medium' ELSE 'high' END=${filters.popularity}` : sql``}
          ${filters.difficulty ? sql`AND ${c.metadata}#>>'{assessment,difficulty}'=${String(filters.difficulty)}` : sql``}
          ${filters.requiresDrawing !== undefined ? sql`AND ${c.metadata}#>>'{assessment,requiresDrawing}'=${String(filters.requiresDrawing)}` : sql``}
          ${filters.requiresCalculation !== undefined ? sql`AND ${c.metadata}#>>'{assessment,requiresCalculation}'=${String(filters.requiresCalculation)}` : sql``}
          ${filters.requiresExperience !== undefined ? sql`AND ${c.metadata}#>>'{assessment,requiresExperience}'=${String(filters.requiresExperience)}` : sql``}
          ${filters.hasAnswer !== undefined ? sql`AND (${c.metadata} ? 'answer' OR COALESCE(jsonb_array_length(${c.metadata}->'answers'),0)>0)=${filters.hasAnswer}` : sql``}
`

const fields = {
  ...c.pick('id', 'batchId', 'kind', 'status', 'origin', 'question'),
  label: b.label,
}

const summary = Table.select(fields)
const detail = Table.select({ ...fields, ...c.pick('claimedBy', 'claimExpiresAt', 'metadata') })

const batch = Table.select({
  ...b.pick('id', 'label', 'origin'),
  count: Table.expression(Schema.Int)`COUNT(${c.id})::integer`,
})

const history = Table.select(e.pick('id', 'status', 'actorId', 'reason', 'note', 'createdAt'))

const linked = Table.select(l.pick('candidateId'))

const links = Table.select({
  ...l.pick('targetId', 'targetType'),
  questionId: Table.expression(Schema.NullOr(Uuid))`COALESCE(${w.questionId},${r.questionId})`,
})

const images = Table.select(i.pick('assetId', 'storageKey'))
const newest = 'createdAt'

const stagedCatalogue = Schema.Struct({
  documents: Schema.Array(Schema.Struct({ id: Uuid, title: Schema.String })),
  categories: Schema.Array(
    Schema.Struct({
      id: Uuid,
      kind: OralCategoryKind,
      name: Schema.String,
      documentId: Schema.optionalKey(Uuid),
    }),
  ),
  subcategories: CategoryReview.fields.children,
  documentMappings: Schema.optionalKey(Schema.Record(Schema.String, ReferenceDocumentId)),
})

const proposal = Table.select({
  ...workItems.pick('id', 'description', 'status'),
  categoryProposal: Table.expression(CategoryReview)`${workItems.categoryProposal}`,
})

const catalogue = Table.select({ catalogue: Table.expression(stagedCatalogue)`${b.catalogue}` })

const approval = Table.select({
  mappings: Table.expression(CategoryMappings)`${oralCategoryApprovals.mappings}`,
})

export const makeCandidateReadStatements = (sql: SqlClient.SqlClient) => ({
  proposal: SqlSchema.findOneOption({
    Request: Uuid,
    Result: proposal.Result,
    execute: id => sql`
      SELECT ${proposal.columns} FROM ${workItems}
      WHERE ${workItems.id} = ${id}
      AND ${workItems.categoryProposal} IS NOT NULL`,
  }),
  catalogue: SqlSchema.findOneOption({
    Request: Uuid,
    Result: catalogue.Result,
    execute: id => sql`
      SELECT ${catalogue.columns} FROM ${b}
      WHERE ${b.id} = ${id}
        AND ${b.catalogue} IS NOT NULL`,
  }),
  approval: SqlSchema.findOneOption({
    Request: Uuid,
    Result: approval.Result,
    execute: id => sql`
      SELECT ${approval.columns} FROM ${oralCategoryApprovals}
      WHERE ${oralCategoryApprovals.sourceId} = ${id}`,
  }),
  paginateBatches: offsetQuery(sql, {
    Request: Schema.Struct({ id: Schema.optional(Uuid), search: Schema.optional(Schema.String) }),
    Result: batch.Result,
    sort: {
      columns: { [newest]: b.createdAt },
      defaultColumn: newest,
      uniqueColumn: b.id,
      defaultDirection: descendingSort,
    },
    rows: filter => {
      const search = filter.search?.trim()

      const conditions = sql.and([
        search ? sql`strpos(lower(${b.label}), lower(${search})) > 0` : sql`true`,
        filter.id ? sql`${b.id} = ${filter.id}` : sql`true`,
      ])

      return sql`
        SELECT ${batch.columns}
        FROM ${b}
        LEFT JOIN ${c} ON ${c.batchId} = ${b.id}
        WHERE ${conditions}
        GROUP BY ${b.id}
      `
    },
  }),
  paginateCandidates: offsetQuery(sql, {
    Request: Schema.Struct({
      batchId: Schema.optional(Uuid),
      search: Schema.optional(Schema.String),
      status: Schema.optional(CandidateStatus),
      kind: Schema.optional(CandidateKind),
      origin: Schema.optional(CandidateOrigin),
    }),
    Result: Schema.Struct({
      ...summary.Result.fields,
      snippet: Schema.optional(Schema.String),
      approximate: Schema.optional(Schema.Boolean),
    }),
    sort: {
      columns: { [newest]: c.createdAt },
      defaultColumn: newest,
      uniqueColumn: c.id,
      defaultDirection: descendingSort,
    },
    rows: query => sql`SELECT ${summary.columns} ${query.search?.trim() ? sql`, hit.snippet, hit.approximate` : sql``}
FROM ${c} JOIN ${b} ON ${b.id}=${c.batchId}
${query.search?.trim() ? sql`JOIN search_material(${query.search.trim()},true,'candidate',NULL,NULL,${query.status ?? null},NULL,NULL,${query.batchId ?? null}, ${query.kind ?? null}, ${query.origin ?? null}) hit ON hit.owner_id=${c.id}` : sql``}
WHERE TRUE
${query.batchId ? sql`AND ${c.batchId}=${query.batchId}` : sql``}
${query.kind ? sql`AND ${c.kind}=${query.kind}` : sql``}
${query.status ? sql`AND ${c.status}=${query.status}` : sql``}
${query.origin ? sql`AND ${c.origin}=${query.origin}` : sql``}`,
  }),
  progress: SqlSchema.findOne({
    Request: EditorialFilters,
    Result: Schema.Struct({
      editing: Schema.Int,
      needsReview: Schema.Int,
      converted: Schema.Int,
      candidates: Schema.Int,
    }),
    execute: filters => sql`
 SELECT COUNT(*) FILTER (WHERE ${c.status}='new' OR (${c.status}='claimed' AND ${c.claimExpiresAt}<=clock_timestamp()))::int AS editing,
 COUNT(*) FILTER (WHERE ${c.status}='needs_review')::int AS needs_review,
 COUNT(*) FILTER (WHERE ${c.status}='converted')::int AS converted, COUNT(*)::int AS candidates
 FROM ${c}
 WHERE ${filters.kind ? sql`${c.kind}=${filters.kind}` : sql`TRUE`}
 ${candidateScope(sql, filters)}`,
  }),
  forDraft: SqlSchema.findAll({
    Request: Uuid,
    Result: linked.Result,
    execute: id =>
      sql`SELECT ${linked.columns} FROM ${l} WHERE ${l.targetId}=${id} AND ${l.targetType}='draft' ORDER BY ${l.candidateId}`,
  }),
  matches: SqlSchema.findAll({
    Request: Uuid,
    Result: Schema.Struct({
      id: Uuid,
      kind: Schema.String,
      question: Schema.String,
      state: Schema.String,
      reasons: Schema.Array(Schema.String),
      revisionId: Schema.NullOr(Uuid),
    }),
    execute:
      id => sql`SELECT owner_id AS id,kind,matched_body AS question,matched_state AS state,reasons,NULLIF(entry_key,'')::uuid AS "revisionId"
      FROM search_material('',true,NULL,${id}) WHERE kind IN ('candidate','oral','written') AND owner_id<>${id}
      ORDER BY score DESC,owner_id LIMIT 20`,
  }),
  find: SqlSchema.findOneOption({
    Request: Uuid,
    Result: detail.Result,
    execute: id =>
      sql`SELECT ${detail.columns} FROM ${c} JOIN ${b} ON ${b.id}=${c.batchId} WHERE ${c.id}=${id}`,
  }),
  paginateHistory: offsetQuery(sql, {
    Request: Uuid,
    Result: history.Result,
    sort: { columns: { [newest]: e.createdAt }, defaultColumn: newest, uniqueColumn: e.id },
    rows: id => sql`SELECT ${history.columns} FROM ${e} WHERE ${e.candidateId}=${id}`,
  }),
  links: SqlSchema.findAll({
    Request: Uuid,
    Result: links.Result,
    execute:
      id => sql`SELECT ${links.columns} FROM ${l} LEFT JOIN ${w} ON ${l.targetType}='draft' AND ${w.id}=${l.targetId}
    LEFT JOIN ${r} ON ${l.targetType}='draft' AND ${r.id}=${l.targetId} WHERE ${l.candidateId}=${id}`,
  }),
  images: SqlSchema.findAll({
    Request: Uuid,
    Result: images.Result,
    execute: id => sql`SELECT ${images.columns} FROM ${i} WHERE ${i.candidateId}=${id}`,
  }),
})
