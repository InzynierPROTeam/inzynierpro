import { describe, expect, it } from '@effect/vitest'
import { Effect } from 'effect'
import { idOf, reportSource } from '~backend/modules/editorial-work/testing/WorkItemSamples.js'

import { actorId, itemId, processingStubs } from '../testing/ProcessingStubs.js'
import * as RedactFieldCommand from './RedactFieldCommand.js'

const redact = (sourceId = reportSource.id) =>
  RedactFieldCommand.execute({ actorId, itemId, sourceId, position: 1, field: 'comment' })

describe('RedactFieldCommand', () => {
  it.effect('hides the field and records it on the item', () => {
    const { entries, layer } = processingStubs()

    return Effect.gen(function* () {
      yield* redact()

      expect(entries).toEqual([
        'begin',
        'check work_items:handle',
        `lock ${itemId}`,
        'redact question_report comment',
        'RecordRedaction',
        `activity redact_field ${itemId}`,
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('refuses a source the item does not have', () => {
    const { entries, layer } = processingStubs()

    return Effect.gen(function* () {
      expect(yield* Effect.flip(redact(idOf(80)))).toMatchObject({
        reason: 'source_not_attached',
      })
      expect(entries.at(-1)).toBe('rollback')
    }).pipe(Effect.provide(layer))
  })

  it.effect('records nothing for a field that cannot be hidden', () => {
    const { entries, layer } = processingStubs({ redactable: false })

    return Effect.gen(function* () {
      expect(yield* Effect.flip(redact())).toMatchObject({ reason: 'field_not_redactable' })
      expect(entries).not.toContain('RecordRedaction')
      expect(entries.at(-1)).toBe('rollback')
    }).pipe(Effect.provide(layer))
  })
})
