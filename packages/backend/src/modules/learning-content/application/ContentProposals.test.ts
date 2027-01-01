import { describe, expect, it } from '@effect/vitest'
import { Uuid } from '@inzpro/domain/common/id'
import { GuidelinesVersionNumber } from '@inzpro/domain/modules/guidelines/guidelines'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Layer, Option, Ref } from 'effect'

import { ContentProposals } from './ContentProposals.js'
import { ContentProposalRepository } from './ports/ContentProposalRepository.js'

const id = (suffix: number) => Uuid.make(`41000000-0000-7000-8000-00000000000${suffix}`)

const proposal = {
  kind: 'written_question' as const,
  revisionId: id(1),
  authorId: UserId.make(id(2)),
  guidelinesVersions: [
    { kind: 'general', version: GuidelinesVersionNumber.make(1) },
    { kind: 'written_question', version: GuidelinesVersionNumber.make(2) },
  ] as const,
  itemId: WorkItemId.make(id(3)),
  basis: Option.some({ readRevisionId: id(4), currentRevisionId: id(5) }),
  sources: [],
}

describe('ContentProposals', () => {
  it.effect('records a proposal built on an outdated revision as needing a check', () =>
    Effect.gen(function* () {
      const added = yield* Ref.make<ReadonlyArray<{ readonly flagged: boolean }>>([])

      const recorded = yield* ContentProposals.use(contentProposals =>
        contentProposals.record(proposal),
      ).pipe(
        Effect.provide(
          ContentProposals.layer.pipe(
            Layer.provide(
              Layer.mock(ContentProposalRepository)({
                add: given => Ref.update(added, all => [...all, given]),
              }),
            ),
          ),
        ),
      )

      expect(recorded).toEqual({ flagged: true })
      expect(yield* Ref.get(added)).toMatchObject([
        {
          flagged: true,
          guidelinesVersions: [
            { kind: 'general', version: 1 },
            { kind: 'written_question', version: 2 },
          ],
        },
      ])
    }),
  )
})
