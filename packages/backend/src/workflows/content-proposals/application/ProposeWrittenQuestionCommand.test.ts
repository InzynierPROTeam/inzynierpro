import { describe, expect, it } from '@effect/vitest'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { mcpQuestionOrigin } from '@inzpro/domain/modules/learning-content/question-draft'
import { proposeWrittenQuestionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Layer } from 'effect'
import { WrittenQuestionDrafts } from '~backend/modules/learning-content/public.js'
import * as fix from '~backend/modules/learning-content/testing/EditingStubs.js'

import * as world from '../testing/ProposalWorld.js'
import * as ProposeWrittenQuestionCommand from './ProposeWrittenQuestionCommand.js'

describe('proposing a written question', () => {
  it.effect('saves it as a draft of an AI client and records its provenance', () => {
    const recorder = fix.makeRecorder()

    const layer = Layer.mergeAll(
      recorder.staff(),
      world.recording(recorder),
      Layer.mock(WrittenQuestionDrafts)({
        create: recorder.answers('create', {
          questionId: fix.writtenId,
          revisionId: fix.writtenDraftId,
          version: fix.version,
        }),
      }),
    )

    return Effect.gen(function* () {
      const recorded = yield* ProposeWrittenQuestionCommand.execute({
        actorId: fix.actorId,
        question: {
          documentId: fix.documentId,
          pathIds: undefined,
          body: 'Pytanie?',
          answers: [],
          explanation: fix.explanation,
          references: [],
        },
        provenance: world.provenance('written_question'),
      })

      expect(recorded.workItemId).toBe(world.workItemId)
      expect(recorder.calls.get('create')?.[2]).toBe(mcpQuestionOrigin)
      expect(recorder.entries).toEqual([
        'begin',
        `require ${contentEditPermission}`,
        'create',
        'exists',
        'exists',
        'attach',
        'record',
        `activity ${proposeWrittenQuestionOperation} ${fix.writtenId}`,
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })
})
