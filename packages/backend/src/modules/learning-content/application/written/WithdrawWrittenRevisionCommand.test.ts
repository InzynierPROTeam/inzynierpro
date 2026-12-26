import { describe, expect, it } from '@effect/vitest'
import { contentPublishPermission } from '@inzpro/domain/common/permission'
import { withdrawWrittenRevisionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Layer, Option } from 'effect'

import * as fix from '../../testing/EditingStubs.js'
import { WrittenQuestionRepository } from '../ports/WrittenQuestionRepository.js'
import * as WithdrawWrittenRevisionCommand from './WithdrawWrittenRevisionCommand.js'

const world = () => {
  const recorder = fix.makeRecorder()

  const layer = Layer.mergeAll(
    recorder.staff(),
    Layer.mock(WrittenQuestionRepository, {
      lockQuestion: recorder.answers('lockQuestion', Option.some(fix.writtenQuestion)),
      withdrawRevision: recorder.answers('withdrawRevision', undefined),
      revisionPublication: recorder.answers(
        'revisionPublication',
        Option.some({ published: true, withdrawn: false }),
      ),
    }),
  )

  return { recorder, layer }
}

const unpublished = () => {
  const recorder = fix.makeRecorder()

  const layer = Layer.merge(
    recorder.staff(),
    Layer.mock(WrittenQuestionRepository, {
      lockQuestion: recorder.answers('lockQuestion', Option.some(fix.writtenQuestion)),
      revisionPublication: recorder.answers('revisionPublication', Option.none()),
    }),
  )

  return { recorder, layer }
}

describe('withdrawing a written revision', () => {
  it.effect('withdraws it with the reason', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      yield* WithdrawWrittenRevisionCommand.execute({
        actorId: fix.actorId,
        questionId: fix.writtenId,
        revisionId: fix.writtenRevisionId,
        reason: 'Błąd.',
      })

      expect(recorder.calls.get('withdrawRevision')).toEqual([
        { revisionId: fix.writtenRevisionId, reason: 'Błąd.' },
      ])
      expect(recorder.entries).toEqual([
        'begin',
        `require ${contentPublishPermission}`,
        'lockQuestion',
        'revisionPublication',
        'withdrawRevision',
        `activity ${withdrawWrittenRevisionOperation} ${fix.writtenId}`,
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('refuses a revision the question never published', () => {
    const { recorder, layer } = unpublished()

    return Effect.gen(function* () {
      const refused = yield* Effect.flip(
        WithdrawWrittenRevisionCommand.execute({
          actorId: fix.actorId,
          questionId: fix.writtenId,
          revisionId: fix.writtenDraftId,
          reason: 'Błąd.',
        }),
      )

      expect(refused._tag).toBe('UnwithdrawableRevision')
      expect(recorder.entries).toContain('rollback')
    }).pipe(Effect.provide(layer))
  })
})
