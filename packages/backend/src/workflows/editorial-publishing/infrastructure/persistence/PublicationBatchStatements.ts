import { Uuid } from '@inzpro/domain/common/id'
import {
  convertedCandidate,
  duplicateCandidate,
  rejectedCandidate,
  writtenCandidate,
  oralCandidate,
  CandidateKind,
} from '@inzpro/domain/modules/candidates/candidate'
import { adminVerification } from '@inzpro/domain/modules/learning-content/question-draft'
import {
  initialRevision,
  cosmeticChange,
  substantiveChange,
} from '@inzpro/domain/modules/learning-content/question-revision'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  candidateEvents as e,
  candidateLinks as link,
  candidateCatalogueTargets as target,
  questionCandidates as c,
} from '~backend/database/tables/editorial-work.js'
import {
  writtenQuestions,
  oralQuestions,
  oralQuestionCategories,
  questionRevisions,
  oralRevisions,
  questionAnswers as a,
  questionReferences as ref,
} from '~backend/database/tables/learning-content.js'
import { referenceDocuments } from '~backend/database/tables/sources.js'
import { offsetQuery } from '~backend/runtime/database/OffsetPagination.js'

import { BatchSelection } from '../../application/ports/PublicationBatchReader.js'
import { BatchSummary, PublicationDraft } from '../../domain/PublicationBatch.js'

const draftsPerBatch = 50

export const BatchPart = Schema.Struct({ kind: CandidateKind, groupId: Uuid, part: Schema.Int })

export const makePublicationBatchStatements = (sql: SqlClient.SqlClient) => {
  const correctAnswer = (revision: typeof questionRevisions) => sql`(
 SELECT ${a.text} FROM ${a}
 WHERE ${a.questionRevisionId} = ${revision.id}
 AND ${a.isCorrect}
)`

  const verified = (kind: CandidateKind) => {
    const written = kind === writtenCandidate
    const q = written ? writtenQuestions : oralQuestions
    const r = written ? questionRevisions : oralRevisions
    const current = r.as('published')
    const group = written ? referenceDocuments : oralQuestionCategories
    const groupId = written ? writtenQuestions.documentId : oralQuestions.categoryId
    const name = written ? referenceDocuments.title : oralQuestionCategories.name
    const document = referenceDocuments.as('source')

    const changed = written
      ? sql`${correctAnswer(questionRevisions)} IS DISTINCT FROM ${correctAnswer(questionRevisions.as('published'))}`
      : sql`${oralRevisions.answer} IS DISTINCT FROM ${oralRevisions.as('published').answer}`

    return sql`
 SELECT ${kind}::text AS kind, ${groupId} AS group_id, ${name} AS name,
 ${q.id} AS question_id,${r.id} AS revision_id,${r.draftVersion} AS version,
 ${written ? questionRevisions.body : oralRevisions.bodyText} AS title,
 CASE WHEN ${current.publishedAt} IS NOT NULL THEN ${current.id} END AS previous_id,
 ${current.withdrawnAt} IS NOT NULL AS withdrawn,
 COALESCE(${r.review}->>'origin',${adminVerification}) AS origin,
 CASE WHEN ${current.publishedAt} IS NULL THEN ${initialRevision}::text
 WHEN ${current.withdrawnAt} IS NOT NULL OR ${changed} THEN ${substantiveChange}::text
 ELSE ${cosmeticChange}::text END AS suggestion
 FROM ${q}
 JOIN ${group} ON ${group.id} = ${groupId}
 JOIN ${current} ON ${current.id} = ${q.currentRevisionId}
 JOIN ${r} ON ${r.questionId} = ${q.id}
 WHERE ${r.publishedAt} IS NULL
 AND ${r.verifiedAt} IS NOT NULL
 AND NOT EXISTS (
 SELECT 1 FROM ${ref}
 JOIN ${document} ON ${document.id} = ${ref.documentId}
 WHERE ${written ? ref.writtenRevisionId : ref.oralRevisionId} = ${r.id}
 AND ${ref.isCritical}
 AND (${ref.verifiedEditionId} IS NULL OR ${ref.verifiedEditionId} IS DISTINCT FROM ${document.currentEditionId})
 )
 `
  }

  const history = (kind: CandidateKind) => {
    const written = kind === writtenCandidate
    const q = written ? writtenQuestions : oralQuestions
    const r = written ? questionRevisions : oralRevisions
    const groupId = written ? writtenQuestions.documentId : oralQuestions.categoryId

    return sql`SELECT ${kind}::text AS kind,${groupId} AS group_id,${q.id} AS question_id,${r.id} AS revision_id,${r.publishedAt} AS published_at
 FROM ${q} JOIN ${r} ON ${r.questionId} = ${q.id}`
  }

  const ranked = () => sql`
 verified AS (${verified(writtenCandidate)} UNION ALL ${verified(oralCandidate)}),
 ranked AS (
 SELECT *, ((ROW_NUMBER() OVER (PARTITION BY kind, group_id ORDER BY revision_id) - 1) / ${draftsPerBatch})::int AS part
 FROM verified
 )`

  return {
    contains: SqlSchema.findOne({
      Request: BatchSelection,
      Result: Schema.Struct({ matches: Schema.Boolean }),
      execute: ({ groupId, kind, questionIds }) => {
        const q = kind === writtenCandidate ? writtenQuestions : oralQuestions

        const group =
          kind === writtenCandidate ? writtenQuestions.documentId : oralQuestions.categoryId

        return sql`SELECT COUNT(*) = ${questionIds.length} AS matches
 FROM ${q}
 WHERE ${group} = ${groupId}
 AND ${q.id} IN ${sql.in(questionIds)}`
      },
    }),
    findDrafts: SqlSchema.findAll({
      Request: Schema.Array(BatchPart),
      Result: Schema.Struct({ ...BatchPart.fields, ...PublicationDraft.fields }),
      execute: parts => sql`
 WITH ${ranked()}
 SELECT * FROM ranked
 WHERE ${sql.or(
   parts.map(
     ({ kind, groupId, part }) =>
       sql`(kind = ${kind} AND group_id = ${groupId} AND part = ${part})`,
   ),
 )}
 ORDER BY random()`,
    }),
    paginatePublicationBatches: offsetQuery(sql, {
      Request: Schema.Void,
      Result: Schema.Struct({ ...BatchSummary.fields, part: Schema.Int }),
      sort: {
        columns: { name: sql`b.name` },
        defaultColumn: 'name',
        uniqueColumn: sql`(b.kind,b.group_id,b.part)`,
      },
      rows: () => sql`
 WITH ${ranked()},
 batches AS (
 SELECT kind,group_id,name,part,
 COUNT(*) FILTER (WHERE previous_id IS NULL)::int AS fresh,
 COUNT(*) FILTER (WHERE previous_id IS NOT NULL)::int AS fixes
 FROM ranked
 GROUP BY kind,group_id,name,part
 ),
 history AS (${history(writtenCandidate)} UNION ALL ${history(oralCandidate)}),
 published AS (SELECT kind,group_id,MAX(published_at) AS latest FROM history GROUP BY kind,group_id)
 SELECT b.*,counts.*
 FROM batches b
 JOIN published p USING (kind,group_id)
 CROSS JOIN LATERAL (
 SELECT COUNT(DISTINCT ${c.id}) FILTER (WHERE ${e.status} = ${convertedCandidate})::int AS converted,
 COUNT(DISTINCT ${c.id}) FILTER (WHERE ${e.status} = ${rejectedCandidate})::int AS rejected,
 COUNT(DISTINCT ${c.id}) FILTER (WHERE ${e.status} = ${duplicateCandidate})::int AS duplicates
 FROM ${c}
 JOIN ${e} ON ${e.candidateId} = ${c.id}
 JOIN ${target} ON ${target.candidateId} = ${c.id}
 WHERE ${c.kind} = b.kind
 AND ${e.status} = ${c.status}
 AND (p.latest IS NULL OR ${e.createdAt} > p.latest)
 AND (
 CASE WHEN b.kind = ${writtenCandidate} THEN ${target.documentId}
 ELSE ${target.categoryId} END = b.group_id::text
 OR EXISTS (
 SELECT 1 FROM ${link}
 JOIN history h ON h.kind = b.kind AND h.group_id = b.group_id
 WHERE ${link.candidateId} = ${c.id}
 AND ((${link.targetType} = 'draft' AND ${link.targetId} = h.revision_id)
 OR (${link.targetType} = 'question' AND ${link.targetId} = h.question_id))
 )
 )
 ) counts`,
    }),
  }
}
