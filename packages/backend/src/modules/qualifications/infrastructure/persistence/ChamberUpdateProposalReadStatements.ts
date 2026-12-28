import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { users } from '~backend/database/tables/identity.js'
import { chamberUpdateProposals } from '~backend/database/tables/qualifications.js'

import { ChamberUpdate } from '../../domain/ChamberUpdate.js'

const proposals = chamberUpdateProposals.as('p')
const authors = users.as('a')

export const makeChamberUpdateProposalReadStatements = (sql: SqlClient.SqlClient) => ({
  findProposal: SqlSchema.findOneOption({
    Request: WorkItemId,
    Result: Schema.Struct({
      itemId: WorkItemId,
      authorName: Schema.OptionFromNullOr(Schema.String),
      createdAt: DateTimeUtc,
      change: ChamberUpdate,
      before: Schema.OptionFromNullOr(ChamberUpdate),
    }),
    execute: itemId => sql`
      SELECT
        ${proposals.itemId},
        ${authors.name} AS author_name,
        ${proposals.createdAt},
        ${proposals.change},
        ${proposals.before}
      FROM ${proposals}
      LEFT JOIN ${authors} ON ${authors.id} = ${proposals.authorId}
      WHERE ${proposals.itemId} = ${itemId}
    `,
  }),
})
