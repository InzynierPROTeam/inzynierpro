import { describe, expect, it } from '@effect/vitest'
import { Effect, Option } from 'effect'

import {
  actorId,
  itemId,
  publishingStubs,
  version,
  oralQuestionId,
  oralRevisionId,
} from '../testing/PublishingStubs.js'
import * as PublishOralDraftCommand from './PublishOralDraftCommand.js'

describe('PublishOralDraftCommand', () => {
  it.effect('publishes the draft and the fix it carries in one transaction', () => {
    const { entries, layer } = publishingStubs()

    return Effect.gen(function* () {
      const resolved = yield* PublishOralDraftCommand.execute({
        actorId,
        target: { questionId: oralQuestionId, revisionId: oralRevisionId, version },
        changeKind: Option.none(),
      })

      expect(resolved).toEqual(Option.some(itemId))
      expect(entries).toEqual([
        'begin',
        'require content:publish',
        'publish',
        `publish fix ${oralRevisionId}`,
        'record publish_oral_draft',
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })
})
