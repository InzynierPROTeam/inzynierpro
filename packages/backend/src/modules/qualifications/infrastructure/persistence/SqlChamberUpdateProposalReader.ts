import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ChamberUpdateProposalReader } from '../../application/ports/ChamberUpdateProposalReader.js'
import { makeChamberUpdateProposalReadStatements } from './ChamberUpdateProposalReadStatements.js'

export const layer = Layer.effect(
  ChamberUpdateProposalReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeChamberUpdateProposalReadStatements(sql)

    return ChamberUpdateProposalReader.of({
      find: Effect.fn('Qualifications.SqlChamberUpdateProposalReader.find')(
        statements.findProposal,
        InfrastructureError.wrap('ChamberUpdateProposalReader'),
      ),
    })
  }),
)
