import { Context, Effect, Layer } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { NewChamberUpdateProposal } from '../domain/ChamberUpdateProposal.js'
import { ChamberUpdateProposalRepository } from './ports/ChamberUpdateProposalRepository.js'

export class ChamberUpdateProposals extends Context.Service<
  ChamberUpdateProposals,
  {
    readonly record: (
      proposal: NewChamberUpdateProposal,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/qualifications/ChamberUpdateProposals') {
  static readonly layer = Layer.effect(
    ChamberUpdateProposals,
    Effect.gen(function* () {
      const chamberUpdateProposalRepository = yield* ChamberUpdateProposalRepository

      return ChamberUpdateProposals.of({
        record: Effect.fn('Qualifications.ChamberUpdateProposals.record')(proposal =>
          chamberUpdateProposalRepository.add(proposal),
        ),
      })
    }),
  )
}
