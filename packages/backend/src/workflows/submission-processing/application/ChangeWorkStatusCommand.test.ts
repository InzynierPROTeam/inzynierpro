import { describe, expect, it } from '@effect/vitest'
import { Effect, Option } from 'effect'

import { actorId, itemId, processingStubs } from '../testing/ProcessingStubs.js'
import * as ChangeWorkStatusCommand from './ChangeWorkStatusCommand.js'

describe('ChangeWorkStatusCommand', () => {
  it.effect('moves the item and the status of its reports in one checked transaction', () => {
    const { entries, layer } = processingStubs()

    return Effect.gen(function* () {
      yield* ChangeWorkStatusCommand.execute({
        actorId,
        itemId,
        status: 'in_progress',
        reply: Option.none(),
        overrides: [],
      })

      expect(entries).toEqual([
        'begin',
        'check work_items:handle',
        `lock ${itemId}`,
        'ChangeStatus',
        'outcomes question_report:in_review app_report:in_review',
        `activity change_work_status ${itemId}`,
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })
})
