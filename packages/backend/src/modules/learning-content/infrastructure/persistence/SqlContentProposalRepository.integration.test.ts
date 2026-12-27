import { expect } from '@effect/vitest'
import { DateTime, Effect, Layer } from 'effect'
import { integration } from '~backend/testing/SharedApi.js'

import { ContentProposalRepository } from '../../application/ports/ContentProposalRepository.js'
import * as Editors from '../../testing/Editors.js'
import { proposedCheck } from '../../testing/ProposedChecks.js'
import * as SqlOralQuestionRepository from './oral/SqlOralQuestionRepository.js'
import * as SqlContentProposalRepository from './SqlContentProposalRepository.js'
import * as SqlKnowledgeCheckRepository from './SqlKnowledgeCheckRepository.js'

const subjects = Layer.mergeAll(
  SqlContentProposalRepository.layer,
  SqlKnowledgeCheckRepository.layer,
  SqlOralQuestionRepository.layer,
).pipe(Layer.provideMerge(Editors.editingRuntime))

integration('SqlContentProposalRepository', shared => {
  shared.layer(subjects)(it => {
    it.effect('keeps a flagged draft waiting until it is cleared once', () =>
      Effect.gen(function* () {
        const contentProposalRepository = yield* ContentProposalRepository
        const proposal = yield* proposedCheck
        const { revisionId, authorId } = proposal

        yield* contentProposalRepository.add({ ...proposal, flagged: true })

        const waiting = yield* contentProposalRepository.awaitsCompatibilityCheck(revisionId)
        const clearance = { actorId: authorId, at: yield* DateTime.now }
        const cleared = yield* contentProposalRepository.clearFlag(revisionId, clearance)
        const again = yield* contentProposalRepository.clearFlag(revisionId, clearance)
        const after = yield* contentProposalRepository.awaitsCompatibilityCheck(revisionId)

        expect([waiting, cleared, again, after]).toEqual([true, true, false, false])
      }),
    )

    it.effect('has nothing to clear on a draft without a flag', () =>
      Effect.gen(function* () {
        const contentProposalRepository = yield* ContentProposalRepository
        const proposal = yield* proposedCheck

        yield* contentProposalRepository.add({ ...proposal, flagged: false })

        expect(yield* contentProposalRepository.awaitsCompatibilityCheck(proposal.revisionId)).toBe(
          false,
        )
        expect(
          yield* contentProposalRepository.clearFlag(proposal.revisionId, {
            actorId: proposal.authorId,
            at: yield* DateTime.now,
          }),
        ).toBe(false)
      }),
    )
  })
})
