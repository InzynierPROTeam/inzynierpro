import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ChamberUpdateProposalRepository } from '../../application/ports/ChamberUpdateProposalRepository.js'
import { makeChamberUpdateProposalStatements } from './ChamberUpdateProposalStatements.js'

export const layer = Layer.effect(
  ChamberUpdateProposalRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeChamberUpdateProposalStatements(sql)

    return ChamberUpdateProposalRepository.of({
      add: Effect.fn('Qualifications.SqlChamberUpdateProposalRepository.add')(function* (proposal) {
        yield* statements.addProposal({ ...proposal, authorId: Option.some(proposal.authorId) })
      }, InfrastructureError.wrap('ChamberUpdateProposalRepository')),
    })
  }),
)
