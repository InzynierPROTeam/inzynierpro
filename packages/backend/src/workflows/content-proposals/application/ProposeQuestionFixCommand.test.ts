import { describe, expect, it } from '@effect/vitest'
import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import { Effect, Layer, Option } from 'effect'
import {
  OralQuestionDrafts,
  WrittenQuestionDrafts,
} from '~backend/modules/learning-content/public.js'
import * as fix from '~backend/modules/learning-content/testing/EditingStubs.js'
import { StaffAccess } from '~backend/modules/staff/public.js'

import * as world from '../testing/ProposalWorld.js'
import * as ProposeQuestionFixCommand from './ProposeQuestionFixCommand.js'
import { QuestionFix } from './QuestionFix.js'

describe('proposing a fix of a question', () => {
  it.effect('revises the question and joins the given work item', () => {
    const recorder = fix.makeRecorder()

    const layer = Layer.mergeAll(
      recorder.staff(),
      Layer.mock(StaffAccess)({ require: recorder.answers('require', undefined) }),
      world.recording(recorder),
      Layer.mock(WrittenQuestionDrafts)({}),
      Layer.mock(OralQuestionDrafts)({
        revise: recorder.answers('revise', {
          questionId: fix.oralId,
          revisionId: fix.oralDraftId,
          version: fix.version,
          replacedRevisionId: fix.oralRevisionId,
        }),
      }),
    )

    return Effect.gen(function* () {
      yield* ProposeQuestionFixCommand.execute({
        actorId: fix.actorId,
        fix: QuestionFix.Oral({
          questionId: fix.oralId,
          readRevisionId: fix.oralRevisionId,
          content: { body: fix.explanation, answer: fix.explanation, references: [] },
        }),
        itemId: Option.some(world.workItemId),
        provenance: world.provenance('oral_question'),
      })

      expect(recorder.calls.get('require')).toEqual([fix.actorId, workItemsHandlePermission])
      expect(recorder.calls.get('attach')).toMatchObject([
        fix.actorId,
        { itemId: Option.some(world.workItemId), questionId: fix.oralId },
      ])
    }).pipe(Effect.provide(layer))
  })
})
