import { describe, expect, it } from '@effect/vitest'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { RecalledQuestionPosition } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { Effect, Layer, Option } from 'effect'
import { idOf, recallSource } from '~backend/modules/editorial-work/testing/WorkItemSamples.js'
import { EditorialQuestions } from '~backend/modules/learning-content/public.js'
import { QualificationDirectory } from '~backend/modules/qualifications/public.js'
import { SubmissionsForEditors } from '~backend/modules/submissions/public.js'
import { recalledSet } from '~backend/modules/submissions/testing/SubmissionSamples.js'

import { actorId, itemId, processingStubs } from '../testing/ProcessingStubs.js'
import * as AssessRecallCommand from './AssessRecallCommand.js'

const questionId = idOf(60)

const preview = {
  revisionId: idOf(61),
  questionId,
  type: 'written_question' as const,
  questionText: 'Pytanie',
  current: true,
  oralBody: Option.none(),
  solution: paragraphs('Wyjaśnienie.'),
  answers: [],
}

const assess = (known: boolean, current: boolean) => {
  const { entries, layer } = processingStubs()

  const effect = AssessRecallCommand.execute({
    actorId,
    itemId,
    sourceId: recallSource.id,
    position: RecalledQuestionPosition.make(1),
    assessment: 'candidate',
    questionId: Option.some(questionId),
  }).pipe(
    Effect.provide(
      Layer.mergeAll(
        layer,
        Layer.mock(SubmissionsForEditors)({
          byReferences: () =>
            Effect.succeed(
              known
                ? [
                    {
                      type: 'recalled_question_set',
                      set: recalledSet,
                      examSession: Option.none(),
                      chamber: Option.none(),
                      locationId: Option.none(),
                      clientVersion: Option.none(),
                    },
                  ]
                : [],
            ),
        }),
        Layer.mock(QualificationDirectory)({
          sessions: Effect.succeed([
            {
              id: recalledSet.context.examSessionId,
              name: 'Sesja',
              generalChamberId: GeneralChamberId.make(idOf(77)),
              writtenAt: recalledSet.createdAt,
            },
          ]),
        }),
        Layer.mock(EditorialQuestions)({
          previews: () => Effect.succeed([{ ...preview, current }]),
        }),
      ),
    ),
  )

  return { entries, effect }
}

describe('AssessRecallCommand', () => {
  it.effect('records the assessment of a recalled question', () =>
    Effect.gen(function* () {
      const { entries, effect } = assess(true, true)

      yield* effect

      expect(entries).toContain('AssessRecall')
      expect(entries.at(-1)).toBe('commit')
    }),
  )

  it.effect('refuses a recall no set has, and a question that is no longer current', () =>
    Effect.gen(function* () {
      for (const [known, current, reason] of [
        [false, true, 'unknown_recalled_question'],
        [true, false, 'unknown_question'],
      ] as const) {
        const { entries, effect } = assess(known, current)

        expect(yield* Effect.flip(effect)).toMatchObject({ reason })
        expect(entries).not.toContain('AssessRecall')
        expect(entries.at(-1)).toBe('rollback')
      }
    }),
  )
})
