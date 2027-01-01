import { Uuid } from '@inzpro/domain/common/id'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  contentProposals,
  contentProposalSources,
} from '~backend/database/tables/learning-content.js'

const proposals = contentProposals.as('p')

export const makeContentProposalStatements = (sql: SqlClient.SqlClient) => {
  const about = (revisionId: typeof Uuid.Encoded) => sql`(
    ${proposals.writtenRevisionId} = ${revisionId}
    OR ${proposals.oralRevisionId} = ${revisionId}
    OR ${proposals.checkRevisionId} = ${revisionId}
  )`

  return {
    addProposal: SqlSchema.findOne({
      Request: contentProposals.insertSchema(
        'writtenRevisionId',
        'oralRevisionId',
        'checkRevisionId',
        'authorId',
        'guidelinesVersions',
        'itemId',
        'basisRevisionId',
        'currentBasisRevisionId',
        'flagged',
      ),
      Result: Schema.Struct({ id: Uuid }),
      execute: values => sql`
        INSERT INTO ${contentProposals} ${sql.insert(values)}
        RETURNING ${contentProposals.id}
      `,
    }),
    addSource: SqlSchema.void({
      Request: contentProposalSources.insertSchema(
        'proposalId',
        'position',
        'documentId',
        'editionId',
        'currentEditionId',
        'address',
        'changed',
      ),
      execute: values => sql`INSERT INTO ${contentProposalSources} ${sql.insert(values)}`,
    }),
    findAwaiting: SqlSchema.findAll({
      Request: Uuid,
      Result: Schema.Struct({ id: Uuid }),
      execute: revisionId => sql`
        SELECT ${proposals.id}
        FROM ${proposals}
        WHERE ${about(revisionId)}
          AND ${proposals.flagged}
          AND ${proposals.clearedAt} IS NULL
      `,
    }),
    clearFlag: SqlSchema.findAll({
      Request: Schema.Struct({
        revisionId: Uuid,
        clearedBy: UserId,
        clearedAt: Schema.DateTimeUtcFromDate,
      }),
      Result: Schema.Struct({ id: Uuid }),
      execute: ({ revisionId, clearedBy, clearedAt }) => sql`
        UPDATE ${proposals}
        SET cleared_by = ${clearedBy}, cleared_at = ${clearedAt}
        WHERE ${about(revisionId)}
          AND ${proposals.flagged}
          AND ${proposals.clearedAt} IS NULL
        RETURNING ${proposals.id}
      `,
    }),
  }
}
