import { describe, expect, it } from '@effect/vitest'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { discardWrittenDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Layer, Option } from 'effect'

import * as fix from '../../testing/EditingStubs.js'
import { WrittenQuestionRepository } from '../ports/WrittenQuestionRepository.js'
import * as DiscardWrittenDraftCommand from './DiscardWrittenDraftCommand.js'

const world = () => {
  const recorder = fix.makeRecorder()

  const layer = Layer.mergeAll(
    recorder.staff(),
    Layer.mock(WrittenQuestionRepository, {
      lockQuestion: recorder.answers('lockQuestion', Option.some(fix.writtenQuestion)),
      discardDraft: recorder.answers('discardDraft', undefined),
      removeUnpublishedQuestion: recorder.answers('removeUnpublishedQuestion', undefined),
    }),
  )

  return { recorder, layer }
}

const fresh = () => {
  const recorder = fix.makeRecorder()

  const layer = Layer.merge(
    recorder.staff(),
    Layer.mock(WrittenQuestionRepository, {
      lockQuestion: recorder.answers(
        'lockQuestion',
        Option.some({ ...fix.writtenQuestion, published: false }),
      ),
      removeUnpublishedQuestion: recorder.answers('removeUnpublishedQuestion', undefined),
    }),
  )

  return { recorder, layer }
}

describe('discarding a written draft', () => {
  it.effect('removes only the draft of a published question', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      const discarded = yield* DiscardWrittenDraftCommand.execute({
        actorId: fix.actorId,
        target: { questionId: fix.writtenId, revisionId: fix.writtenDraftId, version: fix.version },
      })

      expect(discarded).toEqual({ questionRemoved: false })
      expect(recorder.entries).toEqual([
        'begin',
        `require ${contentEditPermission}`,
        'lockQuestion',
        'discardDraft',
        `activity ${discardWrittenDraftOperation} ${fix.writtenId}`,
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('removes a question that was never published', () => {
    const { recorder, layer } = fresh()

    return Effect.gen(function* () {
      const discarded = yield* DiscardWrittenDraftCommand.execute({
        actorId: fix.actorId,
        target: { questionId: fix.writtenId, revisionId: fix.writtenDraftId, version: fix.version },
      })

      expect(discarded).toEqual({ questionRemoved: true })
      expect(recorder.entries).toContain('removeUnpublishedQuestion')
    }).pipe(Effect.provide(layer))
  })
})
