import { describe, expect, it } from '@effect/vitest'
import { Effect, Option } from 'effect'

import { actorId, itemId, publishingStubs, oralQuestionId } from '../testing/PublishingStubs.js'
import * as OpenOralDraftCommand from './OpenOralDraftCommand.js'

const open = (from: typeof itemId | undefined) =>
  OpenOralDraftCommand.execute({
    actorId,
    questionId: oralQuestionId,
    itemId: Option.fromUndefinedOr(from),
  })

describe('OpenOralDraftCommand', () => {
  it.effect('opens a draft on its own without touching any work item', () => {
    const { entries, layer } = publishingStubs({ handlesWork: false })

    return Effect.gen(function* () {
      yield* open(undefined)

      expect(entries).toEqual([
        'begin',
        'require content:edit',
        'open',
        'record open_oral_draft',
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('links the draft as the fix of the item in the same transaction', () => {
    const { entries, layer } = publishingStubs()

    return Effect.gen(function* () {
      yield* open(itemId)

      expect(entries).toEqual([
        'begin',
        'require content:edit',
        'require work_items:handle',
        'open',
        'lock item',
        'LinkFix',
        'record open_oral_draft',
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('opens nothing for an item someone may not handle', () => {
    const { entries, layer } = publishingStubs({ handlesWork: false })

    return Effect.gen(function* () {
      yield* Effect.flip(open(itemId))

      expect(entries.at(-1)).toBe('rollback')
      expect(entries).not.toContain('open')
    }).pipe(Effect.provide(layer))
  })
})
