import { describe, expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { writtenQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { workKindContentProposal } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Layer, Option, Ref } from 'effect'

import { idOf, itemIdOf, itemOf } from '../../testing/WorkItemSamples.js'
import { CandidateRepository } from '../ports/CandidateRepository.js'
import { WorkItemRepository } from '../ports/WorkItemRepository.js'
import { WorkItems } from '../WorkItems.js'
import { ProposalWork } from './ProposalWork.js'

// SAFETY: the constant is the literal it is annotated with.
const proposed = {
  itemId: Option.none(),
  type: writtenQuestionRevision as typeof writtenQuestionRevision,
  questionId: idOf(50),
  revisionId: idOf(51),
}

describe('ProposalWork', () => {
  it.effect('opens an item about the question and links the draft to it', () =>
    Effect.gen(function* () {
      const applied = yield* Ref.make<ReadonlyArray<string>>([])
      const item = itemOf({ kind: workKindContentProposal })

      const stubs = Layer.mergeAll(
        Layer.mock(CandidateRepository)({}),
        Layer.mock(WorkItemRepository)({
          create: () => Effect.succeed(itemIdOf(1)),
          save: events => Ref.update(applied, all => [...all, ...events.map(event => event._tag)]),
        }),
        Layer.mock(WorkItems)({
          lock: () => Effect.succeed(item),
          apply: (_, locked, command) =>
            Ref.update(applied, all => [...all, command._tag]).pipe(Effect.as(locked)),
        }),
      )

      const id = yield* ProposalWork.use(proposalWork =>
        proposalWork.attach(UserId.make(idOf(2)), proposed),
      ).pipe(Effect.provide(ProposalWork.layer.pipe(Layer.provide(stubs))))

      expect(id).toBe(itemIdOf(1))
      expect(yield* Ref.get(applied)).toEqual(['TargetAdded', 'LinkFix'])
    }),
  )
})
