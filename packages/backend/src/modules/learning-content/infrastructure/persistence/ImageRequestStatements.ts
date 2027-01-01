import { cancelledImage } from '@inzpro/domain/modules/learning-content/image-request'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  imageRequests as requests,
  oralKnowledgeCheckRevisions,
  oralRevisions,
  questionRevisions,
  oralKnowledgeChecks,
  oralQuestions,
  writtenQuestions,
} from '~backend/database/tables/learning-content.js'
import * as Table from '~backend/runtime/database/Table.js'

import {
  RequestImage,
  ReviewImage,
  ListImages,
} from '../../application/ports/DraftReviewRepository.js'
import { ImageRequest } from '../../domain/ImageRequest.js'

export const makeImageRequestStatements = (sql: SqlClient.SqlClient) => {
  const columns = sql`${requests.id}, ${requests.proposal}, ${requests.status}, ${requests.decisionReason}, ${requests.assetId}, ${requests.draftId}`

  return {
    lockTarget: SqlSchema.findOneOption({
      Request: RequestImage,
      Result: Schema.Struct({ content: RichContent }),
      execute: ({ proposal: { questionId, field, checkId } }) => {
        const { revision, parent, solution } = {
          answer: {
            revision: oralRevisions,
            parent: oralQuestions,
            solution: oralRevisions.answer,
          },
          explanation: {
            revision: questionRevisions,
            parent: writtenQuestions,
            solution: questionRevisions.explanation,
          },
          knowledge_check: {
            revision: oralKnowledgeCheckRevisions,
            parent: oralKnowledgeChecks,
            solution: oralKnowledgeCheckRevisions.explanation,
          },
        }[field]

        return sql`
 SELECT ${solution} AS content FROM ${revision}
 JOIN ${parent} ON ${parent.id}=${checkId ?? questionId}
 WHERE ${revision.questionId}=${questionId}
 AND ${
   checkId
     ? sql`${oralKnowledgeCheckRevisions.knowledgeCheckId}=${checkId}
 AND EXISTS (
 SELECT 1 FROM ${oralQuestions}
 JOIN ${oralRevisions} ON ${oralRevisions.questionId}=${oralQuestions.id}
 WHERE ${oralQuestions.id}=${questionId} AND ${oralRevisions.withdrawnAt} IS NULL
 AND (${oralRevisions.publishedAt} IS NULL OR ${oralRevisions.id}=${oralQuestions.currentRevisionId})
 )`
     : sql`TRUE`
 }
 AND (${revision.publishedAt} IS NULL OR ${revision.id}=${parent.currentRevisionId})
 AND ${revision.withdrawnAt} IS NULL
 ORDER BY ${revision.publishedAt} NULLS FIRST LIMIT 1 FOR UPDATE OF ${revision}`
      },
    }),
    insert: SqlSchema.findOneOption({
      Request: RequestImage,
      Result: ImageRequest,
      execute: ({ actorId, clientId, proposal }) => sql`
 INSERT INTO ${requests} (${Table.names(requests.requestedBy, requests.requestClient, requests.proposal)})
 SELECT ${actorId}, ${clientId}, ${JSON.stringify(proposal)}::jsonb
 ON CONFLICT DO NOTHING RETURNING ${columns}`,
    }),
    review: SqlSchema.findOneOption({
      Request: ReviewImage,
      Result: ImageRequest,
      execute: ({ id, actorId, clientId, status, reason }) => sql`
 UPDATE ${requests} SET ${Table.names(requests.status)}=${status},
 ${Table.names(requests.decidedBy)}=${actorId}, ${Table.names(requests.decisionClient)}=${clientId ?? null},
 ${Table.names(requests.decisionReason)}=${reason}
 WHERE ${requests.id}=${id}
 AND ${
   status === cancelledImage
     ? sql`${requests.status} IN ('proposed','confirmed')`
     : sql`${requests.status}='proposed' AND ${requests.requestedBy} IS DISTINCT FROM ${actorId}`
 }
 RETURNING ${columns}`,
    }),
    list: SqlSchema.findAll({
      Request: ListImages,
      Result: ImageRequest,
      execute: ({ status, limit, reviewerId }) => sql`SELECT ${columns} FROM ${requests}
 WHERE ${requests.status}=${status}
 AND ${reviewerId ? sql`${requests.requestedBy} IS DISTINCT FROM ${reviewerId}` : sql`TRUE`}
 ORDER BY ${requests.id} LIMIT ${limit ?? null}`,
    }),
  }
}
