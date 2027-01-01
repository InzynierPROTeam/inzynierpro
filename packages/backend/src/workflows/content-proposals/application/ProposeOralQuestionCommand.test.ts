import { describe, expect, it } from '@effect/vitest'
import { mcpQuestionOrigin } from '@inzpro/domain/modules/learning-content/question-draft'
import { Effect, Layer } from 'effect'
import { OralQuestionDrafts } from '~backend/modules/learning-content/public.js'
import * as fix from '~backend/modules/learning-content/testing/EditingStubs.js'

import * as world from '../testing/ProposalWorld.js'
import * as ProposeOralQuestionCommand from './ProposeOralQuestionCommand.js'

describe('proposing an oral question', () => {
  it.effect('keeps nothing when the account may not edit content', () => {
    const recorder = fix.makeRecorder()

    const layer = Layer.mergeAll(
      recorder.staff({ refused: true }),
      world.recording(recorder),
      Layer.mock(OralQuestionDrafts)({
        create: recorder.answers('create', {
          questionId: fix.oralId,
          revisionId: fix.oralDraftId,
          version: fix.version,
        }),
      }),
    )

    return Effect.gen(function* () {
      const failure = yield* Effect.flip(
        ProposeOralQuestionCommand.execute({
          actorId: fix.actorId,
          question: {
            categoryId: fix.categoryId,
            pathIds: undefined,
            body: fix.explanation,
            answer: fix.explanation,
            references: [],
          },
          provenance: world.provenance('oral_question'),
        }),
      )

      expect(failure._tag).toBe('StaffPermissionMissing')
      expect(recorder.entries).not.toContain('create')
    }).pipe(Effect.provide(layer))
  })

  it.effect('saves it as a draft of an AI client', () => {
    const recorder = fix.makeRecorder()

    const layer = Layer.mergeAll(
      recorder.staff(),
      world.recording(recorder),
      Layer.mock(OralQuestionDrafts)({
        create: recorder.answers('create', {
          questionId: fix.oralId,
          revisionId: fix.oralDraftId,
          version: fix.version,
        }),
      }),
    )

    return Effect.gen(function* () {
      const recorded = yield* ProposeOralQuestionCommand.execute({
        actorId: fix.actorId,
        question: {
          categoryId: fix.categoryId,
          pathIds: undefined,
          body: fix.explanation,
          answer: fix.explanation,
          references: [],
        },
        provenance: world.provenance('oral_question'),
      })

      expect(recorded.revisionId).toBe(fix.oralDraftId)
      expect(recorder.calls.get('create')?.[2]).toBe(mcpQuestionOrigin)
    }).pipe(Effect.provide(layer))
  })
})
