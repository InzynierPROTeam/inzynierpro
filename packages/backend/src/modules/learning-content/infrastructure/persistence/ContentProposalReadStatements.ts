import { Uuid } from '@inzpro/domain/common/id'
import { GuidelinesVersionNumber } from '@inzpro/domain/modules/guidelines/guidelines'
import {
  knowledgeCheckRevision,
  oralQuestionRevision,
  writtenQuestionRevision,
} from '@inzpro/domain/modules/learning-content/question-content-revision'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { users } from '~backend/database/tables/identity.js'
import {
  contentProposals,
  contentProposalSources,
} from '~backend/database/tables/learning-content.js'
import * as Table from '~backend/runtime/database/Table.js'

const proposals = contentProposals.as('p')

const sources = contentProposalSources.as('s')

const authors = users.as('a')

const clearers = users.as('c')

const ProposalRow = Schema.Struct({
  id: Uuid,
  kind: Schema.Literals([writtenQuestionRevision, oralQuestionRevision, knowledgeCheckRevision]),
  authorName: Schema.OptionFromNullOr(Schema.String),
  createdAt: Schema.DateTimeUtcFromDate,
  guidelinesVersion: GuidelinesVersionNumber,
  itemId: WorkItemId,
  basisRevisionId: Schema.NullOr(Uuid),
  currentBasisRevisionId: Schema.NullOr(Uuid),
  flagged: Schema.Boolean,
  clearedAt: Schema.OptionFromNullOr(Schema.DateTimeUtcFromDate),
  clearedByName: Schema.OptionFromNullOr(Schema.String),
})

const SourceRow = Schema.Struct(
  Table.select(sources.pick('documentId', 'editionId', 'currentEditionId', 'address', 'changed'))
    .Result.fields,
)

export const makeContentProposalReadStatements = (sql: SqlClient.SqlClient) => {
  const about = (revisionId: typeof Uuid.Encoded) => sql`(
    ${proposals.writtenRevisionId} = ${revisionId}
    OR ${proposals.oralRevisionId} = ${revisionId}
    OR ${proposals.checkRevisionId} = ${revisionId}
  )`

  return {
    findProposal: SqlSchema.findOneOption({
      Request: Uuid,
      Result: ProposalRow,
      execute: revisionId => sql`
        SELECT
          ${proposals.id},
          CASE
            WHEN ${proposals.writtenRevisionId} IS NOT NULL THEN ${writtenQuestionRevision}
            WHEN ${proposals.oralRevisionId} IS NOT NULL THEN ${oralQuestionRevision}
            ELSE ${knowledgeCheckRevision}
          END AS kind,
          ${authors.name} AS author_name,
          ${proposals.createdAt},
          ${proposals.guidelinesVersion},
          ${proposals.itemId},
          ${proposals.basisRevisionId},
          ${proposals.currentBasisRevisionId},
          ${proposals.flagged},
          ${proposals.clearedAt},
          ${clearers.name} AS cleared_by_name
        FROM ${proposals}
        LEFT JOIN ${authors} ON ${authors.id} = ${proposals.authorId}
        LEFT JOIN ${clearers} ON ${clearers.id} = ${proposals.clearedBy}
        WHERE ${about(revisionId)}
      `,
    }),
    findSources: SqlSchema.findAll({
      Request: Uuid,
      Result: SourceRow,
      execute: proposalId => sql`
        SELECT
          ${sources.documentId},
          ${sources.editionId},
          ${sources.currentEditionId},
          ${sources.address},
          ${sources.changed}
        FROM ${sources}
        WHERE ${sources.proposalId} = ${proposalId}
        ORDER BY ${sources.position}
      `,
    }),
  }
}
