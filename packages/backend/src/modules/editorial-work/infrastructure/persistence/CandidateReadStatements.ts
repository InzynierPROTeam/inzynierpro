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
} from '~backend/database/tables/editorial-work.js'
import { offsetQuery } from '~backend/runtime/database/OffsetPagination.js'
import * as Table from '~backend/runtime/database/Table.js'

import { CategoryReview, CategoryMappings } from '../../domain/CategoryReview.js'

const fields = {
  ...c.pick('id', 'batchId', 'kind', 'status', 'origin', 'question'),
  label: b.label,
}

const summary = Table.select(fields)
const detail = Table.select({ ...fields, metadata: c.metadata })

const batch = Table.select({
  ...b.pick('id', 'label', 'origin'),
  count: Table.expression(Schema.Int)`COUNT(${c.id})::integer`,
})

const history = Table.select(e.pick('id', 'status', 'actorId', 'reason', 'note', 'createdAt'))
const links = Table.select(l.pick('targetId', 'targetType'))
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
    execute: id => sql`SELECT ${links.columns} FROM ${l} WHERE ${l.candidateId}=${id}`,
  }),
  images: SqlSchema.findAll({
    Request: Uuid,
    Result: images.Result,
    execute: id => sql`SELECT ${images.columns} FROM ${i} WHERE ${i.candidateId}=${id}`,
  }),
})
