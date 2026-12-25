import { describe, expect, it } from '@effect/vitest'
import { Effect } from 'effect'
import { reportSource } from '~backend/modules/editorial-work/testing/WorkItemSamples.js'

import { actorId, itemId, processingStubs, targetId } from '../testing/ProcessingStubs.js'
import * as MoveSourceCommand from './MoveSourceCommand.js'

describe('MoveSourceCommand', () => {
  it.effect('takes only the moved report and its redactions to the other item', () => {
    const { entries, layer } = processingStubs()

    return Effect.gen(function* () {
      yield* MoveSourceCommand.execute({ actorId, itemId, targetId, sourceId: reportSource.id })

      expect(entries).toEqual([
        'begin',
        'check work_items:handle',
        `lock ${itemId}`,
        `lock ${targetId}`,
        'MoveSource',
        'outcomes question_report:in_review',
        `move redactions ${itemId} ${targetId} question_report`,
        `activity move_source ${itemId}`,
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })
})
