import { describe, expect, it } from '@effect/vitest'
import { Effect } from 'effect'

import { actorId, itemId, processingStubs, targetId } from '../testing/ProcessingStubs.js'
import * as MergeWorkCommand from './MergeWorkCommand.js'

describe('MergeWorkCommand', () => {
  it.effect('locks both items and takes every redaction and report along', () => {
    const { entries, layer } = processingStubs()

    return Effect.gen(function* () {
      yield* MergeWorkCommand.execute({ actorId, itemId, targetId })

      expect(entries).toEqual([
        'begin',
        'check work_items:handle',
        `lock ${itemId}`,
        `lock ${targetId}`,
        'Merge',
        `move redactions ${itemId} ${targetId} all`,
        'outcomes question_report:in_review app_report:in_review',
        `activity merge_work ${itemId}`,
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })
})
