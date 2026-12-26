import { describe, expect, it } from '@effect/vitest'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { Effect, Layer, Option } from 'effect'
import { EditorialQuestions } from '~backend/modules/learning-content/public.js'

import * as Ports from '../../testing/WorkItemPorts.js'
import { idOf, itemIdOf, question } from '../../testing/WorkItemSamples.js'
import { WorkItemReader } from '../ports/WorkItemReader.js'
import * as ListWorkTargetsQuery from './ListWorkTargetsQuery.js'

const current = {
  revisionId: idOf(60),
  questionId: question.targetId,
  type: question.type,
  questionText: 'Pytanie',
  current: true,
  oralBody: Option.none(),
  solution: paragraphs('Bo tak.'),
  answers: [],
}

const other = { type: 'oral_question', targetId: idOf(51) } as const

describe('ListWorkTargetsQuery', () => {
  it.effect('shows each target with its current version, where there is one', () =>
    Effect.gen(function* () {
      const page = yield* ListWorkTargetsQuery.execute({
        actorId: Ports.editor,
        itemId: itemIdOf(1),
        filter: {},
      })

      expect(page.data).toEqual([
        { ...question, preview: Option.some(current) },
        { ...other, preview: Option.none() },
      ])
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          Ports.staffAccess,
          Layer.mock(WorkItemReader)({
            targets: () => Effect.succeed(Ports.pageOf([question, other])),
          }),
          Layer.mock(EditorialQuestions)({
            previews: () =>
              Effect.succeed([
                { ...current, revisionId: idOf(61), current: false },
                current,
                { ...current, questionId: other.targetId, current: false },
              ]),
          }),
        ),
      ),
    ),
  )
})
