import { describe, expect, it } from '@effect/vitest'
import { Effect } from 'effect'

import {
  actorId,
  publishingStubs,
  oralQuestionId,
  oralRevisionId,
  version,
} from '../testing/PublishingStubs.js'
import * as DiscardOralDraftCommand from './DiscardOralDraftCommand.js'

const discard = DiscardOralDraftCommand.execute({
  actorId,
  target: { questionId: oralQuestionId, revisionId: oralRevisionId, version },
})

describe('DiscardOralDraftCommand', () => {
  it.effect('reopens the candidates of the draft in the same transaction', () => {
    const { entries, layer } = publishingStubs()

    return Effect.gen(function* () {
      expect(yield* discard).toEqual({ questionRemoved: false })
      expect(entries).toEqual([
        'begin',
        'require content:edit',
        'discard',
        `revert ${oralRevisionId}`,
        'record discard_oral_draft',
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('reopens candidates of the question when it is removed with its draft', () => {
    const { entries, layer } = publishingStubs({ published: false })

    return Effect.gen(function* () {
      expect(yield* discard).toEqual({ questionRemoved: true })
      expect(entries).toContain(`revert ${oralRevisionId} ${oralQuestionId}`)
    }).pipe(Effect.provide(layer))
  })
})
