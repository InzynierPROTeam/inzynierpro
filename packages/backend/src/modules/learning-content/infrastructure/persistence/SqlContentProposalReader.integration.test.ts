import { expect } from '@effect/vitest'
import { Effect, Layer, Option, Struct } from 'effect'
import { integration } from '~backend/testing/SharedApi.js'

import { ContentProposalReader } from '../../application/ports/ContentProposalReader.js'
import { ContentProposalRepository } from '../../application/ports/ContentProposalRepository.js'
import * as Editors from '../../testing/Editors.js'
import { proposedCheck } from '../../testing/ProposedChecks.js'
import * as SqlOralQuestionRepository from './oral/SqlOralQuestionRepository.js'
import * as SqlContentProposalReader from './SqlContentProposalReader.js'
import * as SqlContentProposalRepository from './SqlContentProposalRepository.js'
import * as SqlKnowledgeCheckRepository from './SqlKnowledgeCheckRepository.js'

const subjects = Layer.mergeAll(
  SqlContentProposalReader.layer,
  SqlContentProposalRepository.layer,
  SqlKnowledgeCheckRepository.layer,
  SqlOralQuestionRepository.layer,
).pipe(Layer.provideMerge(Editors.editingRuntime))

integration('SqlContentProposalReader', shared => {
  shared.layer(subjects)(it => {
    it.effect('reads the provenance of a proposed draft', () =>
      Effect.gen(function* () {
        const contentProposalReader = yield* ContentProposalReader
        const contentProposalRepository = yield* ContentProposalRepository
        const proposal = yield* proposedCheck

        const before = yield* contentProposalReader.find(proposal.revisionId)

        yield* contentProposalRepository.add({ ...proposal, flagged: true })

        const found = Option.getOrThrow(yield* contentProposalReader.find(proposal.revisionId))
        const recorded = Struct.omit(proposal, ['authorId'])

        expect(before).toEqual(Option.none())
        expect(found).toMatchObject({ ...recorded, flagged: true, clearedAt: Option.none() })
        expect(Option.isSome(found.authorName)).toBe(true)
      }),
    )
  })
})
