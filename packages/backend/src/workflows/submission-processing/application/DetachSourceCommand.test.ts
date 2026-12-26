import { describe, expect, it } from '@effect/vitest'
import { EditorReply } from '@inzpro/domain/modules/submissions/submission'
import { Effect } from 'effect'
import { reportSource } from '~backend/modules/editorial-work/testing/WorkItemSamples.js'

import { actorId, itemId, processingStubs } from '../testing/ProcessingStubs.js'
import * as DetachSourceCommand from './DetachSourceCommand.js'

describe('DetachSourceCommand', () => {
  it.effect('rejects only the detached report', () => {
    const { entries, layer } = processingStubs()

    return Effect.gen(function* () {
      yield* DetachSourceCommand.execute({
        actorId,
        itemId,
        sourceId: reportSource.id,
        reply: EditorReply.make('To nie dotyczy tego pytania.'),
      })

      expect(entries).toEqual([
        'begin',
        'check work_items:handle',
        `lock ${itemId}`,
        'DetachSource',
        'outcomes question_report:rejected',
        `activity detach_source ${itemId}`,
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })
})
