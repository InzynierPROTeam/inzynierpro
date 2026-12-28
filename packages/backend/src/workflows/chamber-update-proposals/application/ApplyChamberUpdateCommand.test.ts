import { describe, expect, it } from '@effect/vitest'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { applyChamberUpdateOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect, Option } from 'effect'
import * as fix from '~backend/modules/qualifications/testing/CatalogueStubs.js'
import * as samples from '~backend/modules/qualifications/testing/ChamberUpdateSamples.js'

import { chamberProposalWorld } from '../testing/ChamberProposalWorld.js'
import * as ApplyChamberUpdateCommand from './ApplyChamberUpdateCommand.js'

const apply = ApplyChamberUpdateCommand.execute({
  actorId: fix.actorId,
  itemId: samples.proposalItemId,
})

const announcement = Option.some({
  sessionId: ExamSessionId.make('90000000-0000-7000-8000-000000000001'),
  name: 'Sesja Wiosenna',
  writtenAt: DateTime.makeUnsafe('2027-05-28T09:00:00.000Z'),
  isConfirmed: true,
  oralPlanningAt: DateTime.makeUnsafe('2027-06-01T09:00:00.000Z'),
  selectionClosesAt: DateTime.makeUnsafe('2027-07-01T09:00:00.000Z'),
  published: true,
  sourceUrl: 'https://example.org',
})

describe('applying a proposed chamber update', () => {
  it.effect('writes it, closes the item and logs it in one transaction', () => {
    const { journal, layer } = chamberProposalWorld()

    return Effect.gen(function* () {
      yield* apply

      expect(journal.entries).toEqual([
        'begin',
        'require chambers:manage',
        'settle done',
        'apply',
        `activity ${applyChamberUpdateOperation} ${samples.proposalItemId}`,
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('announces a new written date', () => {
    const { journal, layer } = chamberProposalWorld({ announcement })

    return Effect.gen(function* () {
      yield* apply

      expect(journal.entries).toContain('announce Sesja Wiosenna')
    }).pipe(Effect.provide(layer))
  })

  it.effect('refuses an item without a proposal', () => {
    const { journal, layer } = chamberProposalWorld({ proposed: false })

    return Effect.gen(function* () {
      expect((yield* Effect.flip(apply))._tag).toBe('WorkItemNotFound')
      expect(journal.entries.at(-1)).toBe('rollback')
    }).pipe(Effect.provide(layer))
  })
})
