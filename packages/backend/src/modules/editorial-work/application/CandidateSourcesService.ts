import type { Uuid } from '@inzpro/domain/common/id'
import { Context, Effect, Layer } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { CandidateReader } from './ports/CandidateReader.js'

export class CandidateSourcesService extends Context.Service<
  CandidateSourcesService,
  {
    readonly progress: CandidateReader['Service']['progress']
    readonly forDraft: (id: Uuid) => Effect.Effect<readonly Uuid[], InfrastructureError>
  }
>()('backend/editorial-work/CandidateSourcesService') {
  static readonly layer = Layer.effect(
    CandidateSourcesService,
    Effect.gen(function* () {
      const candidateReader = yield* CandidateReader

      return CandidateSourcesService.of({
        progress: input => candidateReader.progress(input),
        forDraft: Effect.fn('EditorialWork.CandidateSourcesService.forDraft')(id =>
          candidateReader.forDraft(id),
        ),
      })
    }),
  )
}
