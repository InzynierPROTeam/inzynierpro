import { Uuid } from '@inzpro/domain/common/id'
import { CandidateStatus, CandidateKind } from '@inzpro/domain/modules/candidates/candidate'
import { oralCandidate } from '@inzpro/domain/modules/candidates/candidate'
import {
  importancePriority,
  popularityPriority,
} from '@inzpro/domain/modules/candidates/editorial-filters'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { workItems, oralCategoryApprovals } from '~backend/database/tables/editorial-work.js'
import {
  questionCandidates as c,
  candidateBatches as b,
  candidateEvents as e,
  candidateLinks as l,
  candidateCatalogueTargets as t,
} from '~backend/database/tables/editorial-work.js'
import { writtenQuestions, oralQuestions } from '~backend/database/tables/learning-content.js'
import { pathOralCategories as o } from '~backend/database/tables/learning-content.js'
import {
  qualificationPaths as p,
  specializations as s,
  qualificationKinds as k,
  qualificationScopes as scope,
} from '~backend/database/tables/qualifications.js'
import { pathDocuments as d } from '~backend/database/tables/sources.js'
import * as Table from '~backend/runtime/database/Table.js'

import { ClaimFilters } from '../../domain/ClaimFilters.js'
import { candidateScope, reports } from './CandidateReadStatements.js'

const candidateTarget = 'candidate'
const questionTarget = 'question'

const path = Table.select(p.pick('id'))
const linked = Table.select(l.pick('candidateId'))

const claimed = Table.select(c.pick('id', 'batchId', 'kind', 'status', 'question'))
const receipt = Table.select(c.pick('id', 'batchId', 'status'))

const added = Table.select(b.pick('id'))

export const makeCandidateStatements = (sql: SqlClient.SqlClient) => ({
  recommendations: SqlSchema.findAll({
    Request: Schema.Struct({ ids: Schema.Array(Uuid), kind: CandidateKind, scopeId: Uuid }),
    Result: path.Result,
    execute: ({ ids, kind, scopeId }) => sql`
     SELECT ${path.columns} FROM ${p}
     JOIN ${s} ON ${s.id}=${p.specializationId}
     JOIN ${k} ON ${k.id}=${p.qualificationKindId}
     JOIN ${scope} ON ${scope.id}=${p.qualificationScopeId}
     ${kind === oralCandidate ? sql`JOIN ${o} ON ${o.qualificationPathId}=${p.id} AND ${o.categoryId}=${scopeId}` : sql`JOIN ${d} ON ${d.qualificationPathId}=${p.id} AND ${d.documentId}=${scopeId}`}
     WHERE EXISTS (SELECT 1 FROM ${c} WHERE ${c.id} IN ${sql.in(ids)}
       AND (${c.metadata}->>'qualificationPathId'=${p.id}::text OR EXISTS (
         SELECT 1 FROM jsonb_array_elements_text(${c.metadata}#>'{classification,recommendedPaths}') recommendation
         WHERE split_part(recommendation,'/',2)=${s.code} AND split_part(recommendation,'/',3)=${k.code}
           AND split_part(recommendation,'/',4)=${scope.code})))
     ORDER BY ${p.id}`,
  }),
  lockConversion: SqlSchema.findAll({
    Request: Schema.Struct({
      actorId: UserId,
      converted: CandidateStatus,
      draft: Schema.String,
      ids: Schema.Array(Uuid),
      kind: CandidateKind,
      revisionId: Uuid,
    }),
    Result: linked.Result,
    execute: ({ actorId, ids, kind, revisionId, converted, draft }) => sql`
     WITH eligible AS (
       SELECT ${c.id} FROM ${c}
       WHERE ${c.id} IN ${sql.in(ids)} AND ${c.kind}=${kind}
       AND (${c.status}='converted' OR (${c.status}='claimed' AND ${c.claimedBy}=${actorId} AND ${c.claimExpiresAt}>clock_timestamp()))
       ORDER BY ${c.id} FOR UPDATE
     ), changed AS (
       UPDATE ${c} SET ${Table.names(c.status)}=${converted},${Table.names(c.claimedBy)}=NULL,${Table.names(c.claimExpiresAt)}=NULL
       WHERE ${c.id} IN (SELECT id FROM eligible) AND (SELECT count(*) FROM eligible)=${ids.length}
       RETURNING ${c.id}
     )
     INSERT INTO ${l} (${Table.names(l.candidateId, l.targetType, l.targetId)})
     SELECT id,${draft},${revisionId} FROM changed
     RETURNING ${linked.columns}`,
  }),
  reopen: SqlSchema.findAll({
    Request: Schema.Struct({
      removedIds: Schema.Array(Uuid),
      converted: CandidateStatus,
      duplicate: CandidateStatus,
      to: CandidateStatus,
    }),
    Result: linked.Result,
    execute: ({ removedIds, converted, duplicate, to }) => sql`
     WITH removed AS (
       DELETE FROM ${l}
       WHERE ${l.targetType} IN ('draft','question') AND ${l.targetId} IN ${sql.in(removedIds)}
       RETURNING ${linked.columns}
     )
     UPDATE ${c} SET ${Table.names(c.status)}=${to},${Table.names(c.claimedBy)}=NULL,${Table.names(c.claimExpiresAt)}=NULL
     WHERE ${c.id} IN (SELECT candidate_id FROM removed)
       AND ${c.status} IN (${converted},${duplicate})
       AND NOT EXISTS (
         SELECT 1 FROM ${l}
         WHERE ${l.candidateId}=${c.id}
           AND ${l.targetId} NOT IN ${sql.in(removedIds)}
           AND (${l.targetType} IN ('draft','question') OR (${c.status}=${duplicate} AND ${l.targetType}=${candidateTarget}))
       )
     RETURNING ${c.id} AS candidate_id`,
  }),
  expire: SqlSchema.findAll({
    Request: CandidateStatus,
    Result: Table.select(c.pick('id')).Result,
    execute: status => sql`
      UPDATE ${c} SET ${Table.names(c.status)}=${status}, ${Table.names(c.claimedBy)}=NULL, ${Table.names(c.claimExpiresAt)}=NULL
      WHERE ${c.status}='claimed' AND ${c.claimExpiresAt} <= clock_timestamp()
      RETURNING ${c.id}`,
  }),
  lockClaim: SqlSchema.findAll({
    Request: Schema.Struct({
      actorId: UserId,
      claimedStatus: CandidateStatus,
      lifetime: Schema.Int,
      ...ClaimFilters.fields,
    }),
    Result: claimed.Result,
    execute: ({
      actorId,
      kind,
      batchId,
      source,
      limit,
      claimedStatus,
      lifetime,
      ...filters
    }) => sql`
      WITH selected AS (
        SELECT ${c.id} FROM ${c}
        WHERE ${c.status} = 'new'
          ${kind ? sql`AND ${c.kind} = ${kind}` : sql``}
          ${source ? sql`AND ${c.origin} = ${source}` : sql``}
          ${batchId ? sql`AND ${c.batchId} = ${batchId}` : sql``}
<<<<<<< HEAD
          ${candidateScope(sql, filters)}
=======
          ${filters.documentId ? sql`AND EXISTS (SELECT 1 FROM ${t} WHERE ${t.candidateId}=${c.id} AND ${t.documentId}=${filters.documentId})` : sql``}
          ${filters.categoryId ? sql`AND EXISTS (SELECT 1 FROM ${t} WHERE ${t.candidateId}=${c.id} AND ${t.categoryId}=${filters.categoryId})` : sql``}
          ${filters.subcategoryId ? sql`AND EXISTS (SELECT 1 FROM ${t} WHERE ${t.candidateId}=${c.id} AND ${t.subcategoryId}=${filters.subcategoryId})` : sql``}
          ${filters.path ? sql`AND (${c.metadata}#>'{classification,paths}' ? ${filters.path} OR ${c.metadata}->>'qualificationPathId'=${filters.path})` : sql``}
          ${filters.specialty ? sql`AND EXISTS (SELECT 1 FROM jsonb_array_elements_text(${c.metadata}#>'{classification,paths}') path WHERE split_part(path,'/',2)=${filters.specialty})` : sql``}
          ${filters.importance ? sql`AND ${c.metadata}#>>'{assessment,usefulness}'=${filters.importance}` : sql``}
          ${filters.popularity ? sql`AND CASE WHEN ${reports}=0 THEN 'unobserved' WHEN ${reports}=1 THEN 'single' WHEN ${reports}<5 THEN 'medium' ELSE 'high' END=${filters.popularity}` : sql``}
          ${filters.difficulty ? sql`AND ${c.metadata}#>>'{assessment,difficulty}'=${String(filters.difficulty)}` : sql``}
          ${filters.requiresDrawing !== undefined ? sql`AND ${c.metadata}#>>'{assessment,requiresDrawing}'=${String(filters.requiresDrawing)}` : sql``}
          ${filters.requiresCalculation !== undefined ? sql`AND ${c.metadata}#>>'{assessment,requiresCalculation}'=${String(filters.requiresCalculation)}` : sql``}
          ${filters.requiresExperience !== undefined ? sql`AND ${c.metadata}#>>'{assessment,requiresExperience}'=${String(filters.requiresExperience)}` : sql``}
          ${filters.hasAnswer !== undefined ? sql`AND (${c.metadata} ? 'answer' OR COALESCE(jsonb_array_length(${c.metadata}->'answers'),0)>0)=${filters.hasAnswer}` : sql``}
>>>>>>> fix/378-09-publication
        ORDER BY ${filters.priority === popularityPriority ? sql`${reports} DESC,` : sql``}
          ${filters.priority === importancePriority ? sql`CASE ${c.metadata}#>>'{assessment,usefulness}' WHEN 'core' THEN 1 WHEN 'standard' THEN 2 WHEN 'supplementary' THEN 3 ELSE 4 END,` : sql``}
          ${c.createdAt},${c.id}
        LIMIT ${limit} FOR UPDATE SKIP LOCKED
      ), changed AS (
        UPDATE ${c} SET ${Table.names(c.status)}=${claimedStatus}, ${Table.names(c.claimedBy)}=${actorId}, ${Table.names(c.claimExpiresAt)}=clock_timestamp()+make_interval(hours=>${lifetime})
        WHERE ${c.id} IN (SELECT id FROM selected)
        RETURNING ${claimed.columns}
      ) SELECT * FROM changed ORDER BY id`,
  }),
  lockReview: SqlSchema.void({
    Request: Uuid,
    execute: id => sql`SELECT pg_advisory_xact_lock(hashtextextended(${`oral-review:${id}`},0))`,
  }),
  saveProposal: SqlSchema.void({
    Request: Schema.Struct({ id: WorkItemId, proposal: Schema.fromJsonString(Schema.JsonObject) }),
    execute: ({ id, proposal }) => sql`
      UPDATE ${workItems}
      SET ${Table.names(workItems.categoryProposal)} = ${proposal}::jsonb
      WHERE ${workItems.id} = ${id}`,
  }),
  approve: SqlSchema.void({
    Request: oralCategoryApprovals.insertSchema('sourceId', 'mappings', 'approvedBy'),
    execute: row => sql`INSERT INTO ${oralCategoryApprovals} ${sql.insert(row)}`,
  }),
  batch: SqlSchema.findOne({
    Request: b.insertSchema('origin', 'label', 'description', 'catalogue'),
    Result: added.Result,
    execute: row => sql`INSERT INTO ${b} ${sql.insert(row)} RETURNING ${added.columns}`,
  }),
  add: SqlSchema.findOne({
    Request: c.insertSchema('batchId', 'kind', 'question', 'metadata', 'origin', 'externalId'),
    Result: receipt.Result,
    execute: row => sql`INSERT INTO ${c} ${sql.insert(row)} RETURNING ${receipt.columns}`,
  }),
  event: SqlSchema.void({
    Request: e.insertSchema('candidateId', 'actorId', 'status', 'reason', 'note'),
    execute: row => sql`INSERT INTO ${e} ${sql.insert(row)}`,
  }),
  link: SqlSchema.void({
    Request: l.insertSchema('candidateId', 'targetId', 'targetType'),
    execute: row => sql`INSERT INTO ${l} ${sql.insert(row)} ON CONFLICT DO NOTHING`,
  }),
  decide: SqlSchema.findOneOption({
    Request: Schema.Struct({
      id: Uuid,
      status: CandidateStatus,
      sources: Schema.Array(CandidateStatus),
      claimant: Schema.optional(UserId),
      target: Schema.optional(
        Schema.Struct({
          targetId: Uuid,
          targetType: Schema.Literals(['question', 'candidate', 'draft']),
        }),
      ),
    }),
    Result: receipt.Result,
    execute: ({ id, status, sources, claimant, target }) => sql`UPDATE ${c}
      SET status = ${status}, ${Table.names(c.claimedBy)}=NULL, ${Table.names(c.claimExpiresAt)}=NULL
      WHERE ${c.id} = ${id}
        AND ${c.status} IN ${sql.in(sources)}
        ${claimant ? sql`AND ${c.claimedBy}=${claimant} AND ${c.claimExpiresAt}>clock_timestamp()` : sql``}
        ${
          target?.targetType === candidateTarget
            ? sql`AND ${c.id} <> ${target.targetId} AND EXISTS (
          SELECT 1 FROM ${c} other WHERE other.id=${target.targetId} AND other.kind=${c.kind} AND other.status NOT IN ('duplicate','rejected')
        )`
            : sql``
        }
        ${
          target?.targetType === questionTarget
            ? sql`AND (
          (${c.kind}='oral' AND EXISTS (SELECT 1 FROM ${oralQuestions} WHERE ${oralQuestions.id}=${target.targetId}))
          OR (${c.kind}='written' AND EXISTS (SELECT 1 FROM ${writtenQuestions} WHERE ${writtenQuestions.id}=${target.targetId}))
        )`
            : sql``
        }
      RETURNING ${receipt.columns}`,
  }),
})
