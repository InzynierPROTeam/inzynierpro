import { type SqlClient, SqlSchema } from 'effect/sql'
import { chamberUpdateProposals } from '~backend/database/tables/qualifications.js'

export const makeChamberUpdateProposalStatements = (sql: SqlClient.SqlClient) => ({
  addProposal: SqlSchema.void({
    Request: chamberUpdateProposals.insertSchema('itemId', 'authorId', 'change', 'before'),
    execute: values => sql`INSERT INTO ${chamberUpdateProposals} ${sql.insert(values)}`,
  }),
})
