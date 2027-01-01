import { describe, expect, it } from '@effect/vitest'
import { contentVerifyPermission } from '@inzpro/domain/common/permission'
import { QuestionDraftVersion } from '@inzpro/domain/modules/learning-content/question-draft'
import { verifyOralDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Layer, Option } from 'effect'

import * as fix from '../../testing/EditingStubs.js'
import { DraftReviewRepository } from '../ports/DraftReviewRepository.js'
import { OralQuestionRepository } from '../ports/OralQuestionRepository.js'
import * as VerifyOralDraftCommand from './VerifyOralDraftCommand.js'

const world = (complete = true, blocker = Option.none<string>()) => {
  const recorder = fix.makeRecorder()

  const layer = Layer.mergeAll(
    recorder.staff(),
    fix.noFlaggedProposals,
    Layer.mock(DraftReviewRepository, {
      details: () => Effect.succeed({ complete, expertAllowed: true, blocker, checks: [] }),
    }),
    Layer.mock(OralQuestionRepository, {
      publishableContent: () =>
        Effect.succeedSome({ body: fix.explanation, answer: fix.explanation }),
      lockQuestion: recorder.answers('lockQuestion', Option.some(fix.oralQuestion)),
      essentialReferences: recorder.answers('essentialReferences', []),
      recordVerification: recorder.answers('recordVerification', undefined),
    }),
  )

  return { recorder, layer }
}

describe('verifying a oral draft', () => {
  it.effect('refuses a draft held for review before writing verification', () => {
    const { recorder, layer } = world(true, Option.some('Missing source.'))

    return Effect.gen(function* () {
      const refused = yield* Effect.flip(
        VerifyOralDraftCommand.execute({
          actorId: fix.actorId,
          target: {
            questionId: fix.oralId,
            revisionId: fix.oralDraftId,
            version: fix.version,
          },
          verification: { kind: 'expert', reasoning: 'Praktyka.' },
        }),
      )

      expect(refused._tag).toBe('DraftNeedsReview')
      expect(recorder.calls.has('recordVerification')).toBe(false)
    }).pipe(Effect.provide(layer))
  })

  it.effect('refuses incomplete classification before writing verification', () => {
    const { recorder, layer } = world(false)

    return Effect.gen(function* () {
      const refused = yield* Effect.flip(
        VerifyOralDraftCommand.execute({
          actorId: fix.actorId,
          target: { questionId: fix.oralId, revisionId: fix.oralDraftId, version: fix.version },
          verification: { kind: 'expert', reasoning: 'Praktyka.' },
        }),
      )

      expect(refused._tag).toBe('DraftVerificationMismatch')
      expect(recorder.calls.has('recordVerification')).toBe(false)
    }).pipe(Effect.provide(layer))
  })

  it.effect('records who verified it and why', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      yield* VerifyOralDraftCommand.execute({
        actorId: fix.actorId,
        noChecksReason: 'Praktyka.',
        target: { questionId: fix.oralId, revisionId: fix.oralDraftId, version: fix.version },
        verification: { kind: 'expert', reasoning: 'Praktyka.' },
      })

      expect(recorder.calls.get('recordVerification')).toMatchObject([
        fix.oralDraftId,
        { verifierId: fix.actorId, expertReasoning: Option.some('Praktyka.') },
      ])
      expect(recorder.entries).toEqual([
        'begin',
        `require ${contentVerifyPermission}`,
        'lockQuestion',
        'essentialReferences',
        'recordVerification',
        `activity ${verifyOralDraftOperation} ${fix.oralId}`,
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('records nothing for a stale draft', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      const refused = yield* Effect.flip(
        VerifyOralDraftCommand.execute({
          actorId: fix.actorId,
          target: {
            questionId: fix.oralId,
            revisionId: fix.oralDraftId,
            version: QuestionDraftVersion.make(2),
          },
          verification: { kind: 'expert', reasoning: 'Praktyka.' },
        }),
      )

      expect(refused._tag).toBe('StaleDraft')
      expect(recorder.entries).toContain('rollback')
      expect(recorder.calls.has('recordVerification')).toBe(false)
    }).pipe(Effect.provide(layer))
  })

  it.effect('waits for an editor to check what changed under a proposal', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      const refused = yield* Effect.flip(
        VerifyOralDraftCommand.execute({
          actorId: fix.actorId,
          target: { questionId: fix.oralId, revisionId: fix.oralDraftId, version: fix.version },
          verification: { kind: 'expert', reasoning: 'Praktyka.' },
        }),
      )

      expect(refused._tag).toBe('CompatibilityCheckPending')
      expect(recorder.calls.has('recordVerification')).toBe(false)
    }).pipe(Effect.provide(Layer.merge(layer, fix.flaggedProposals)))
  })
})
