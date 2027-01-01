import { describe, expect, it } from '@effect/vitest'
import { Effect } from 'effect'

import {
  actorId,
  publishingStubs,
  writtenQuestionId,
  writtenRevisionId,
  version,
} from '../testing/PublishingStubs.js'
import * as DiscardWrittenDraftCommand from './DiscardWrittenDraftCommand.js'

const discard = DiscardWrittenDraftCommand.execute({
  actorId,
  target: { questionId: writtenQuestionId, revisionId: writtenRevisionId, version },
})

describe('DiscardWrittenDraftCommand', () => {
  it.effect('reopens the candidates of the draft in the same transaction', () => {
    const { entries, layer } = publishingStubs()

    return Effect.gen(function* () {
      expect(yield* discard).toEqual({ questionRemoved: false })
      expect(entries).toEqual([
        'begin',
        'require content:edit',
        'discard',
        `revert ${writtenRevisionId}`,
        'record discard_written_draft',
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('reopens candidates of the question when it is removed with its draft', () => {
    const { entries, layer } = publishingStubs({ published: false })

    return Effect.gen(function* () {
      expect(yield* discard).toEqual({ questionRemoved: true })
      expect(entries).toContain(`revert ${writtenRevisionId} ${writtenQuestionId}`)
    }).pipe(Effect.provide(layer))
  })
})
