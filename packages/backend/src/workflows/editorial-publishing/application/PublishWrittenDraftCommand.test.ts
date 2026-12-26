import { describe, expect, it } from '@effect/vitest'
import { Effect, Option } from 'effect'

import {
  actorId,
  itemId,
  publishingStubs,
  version,
  writtenQuestionId,
  writtenRevisionId,
} from '../testing/PublishingStubs.js'
import * as PublishWrittenDraftCommand from './PublishWrittenDraftCommand.js'

describe('PublishWrittenDraftCommand', () => {
  it.effect('publishes the draft and the fix it carries in one transaction', () => {
    const { entries, layer } = publishingStubs()

    return Effect.gen(function* () {
      const resolved = yield* PublishWrittenDraftCommand.execute({
        actorId,
        target: { questionId: writtenQuestionId, revisionId: writtenRevisionId, version },
        changeKind: Option.none(),
      })

      expect(resolved).toEqual(Option.some(itemId))
      expect(entries).toEqual([
        'begin',
        'require content:publish',
        'publish',
        `publish fix ${writtenRevisionId}`,
        'record publish_written_draft',
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })
})
