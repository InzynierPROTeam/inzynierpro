import { describe, expect, it } from '@effect/vitest'
import { PageLimit, PageNumber } from '@inzpro/domain/common/pagination'
import { RecalledQuestionPosition } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { Effect, Layer, Option } from 'effect'
import { WorkItemSources } from '~backend/modules/editorial-work/public.js'
import {
  editor,
  outsider,
  pageOf,
  staffAccess,
} from '~backend/modules/editorial-work/testing/WorkItemPorts.js'
import { idOf, itemIdOf } from '~backend/modules/editorial-work/testing/WorkItemSamples.js'
import { EditorialQuestions } from '~backend/modules/learning-content/public.js'
import { SubmissionsForEditors } from '~backend/modules/submissions/public.js'
import {
  questionReport,
  recalledSet,
} from '~backend/modules/submissions/testing/SubmissionSamples.js'

import * as ListWorkSourcesQuery from './ListWorkSourcesQuery.js'

const sent = {
  clientVersion: Option.none(),
  locationId: Option.none(),
  examSession: Option.none(),
  chamber: Option.none(),
}

const submissions = [
  { ...sent, type: 'recalled_question_set' as const, set: recalledSet },
  { ...sent, type: 'question_report' as const, report: questionReport },
]

const sources = [
  { type: 'question_report' as const, id: questionReport.id, path: Option.none(), attached: true },
  {
    type: 'recalled_question_set' as const,
    id: recalledSet.id,
    path: Option.none(),
    attached: true,
  },
  { type: 'app_report' as const, id: idOf(90), path: Option.none(), attached: true },
]

const preview = {
  revisionId: questionReport.target.revisionId,
  questionId: idOf(60),
  type: 'written_question' as const,
  questionText: 'Pytanie',
  current: true,
  oralBody: Option.none(),
  solution: paragraphs('Wyjaśnienie.'),
  answers: [],
}

const layer = Layer.mergeAll(
  staffAccess,
  Layer.mock(WorkItemSources)({
    list: () => Effect.succeed(pageOf(sources)),
    assessments: () =>
      Effect.succeed([
        {
          sourceId: recalledSet.id,
          position: RecalledQuestionPosition.make(1),
          assessment: 'candidate',
          questionId: Option.none(),
        },
      ]),
  }),
  Layer.mock(SubmissionsForEditors)({ byReferences: () => Effect.succeed(submissions) }),
  Layer.mock(EditorialQuestions)({ previews: () => Effect.succeed([preview]) }),
)

const list = (actorId = editor) =>
  ListWorkSourcesQuery.execute({
    actorId,
    itemId: itemIdOf(1),
    page: { page: PageNumber.make(1), limit: PageLimit.make(10) },
  })

describe('ListWorkSourcesQuery', () => {
  it.effect('describes each source in the order of the item and leaves out a deleted one', () =>
    Effect.gen(function* () {
      const { data } = yield* list()

      expect(data.map(({ id }) => id)).toEqual([questionReport.id, recalledSet.id])
      expect(data[0]).toMatchObject({
        category: Option.some('wrong_answer'),
        preview: Option.some(preview),
        recalls: [],
      })
      expect(data[1]!.recalls).toMatchObject([
        { position: 1, assessment: Option.some('candidate'), questionId: Option.none() },
      ])
    }).pipe(Effect.provide(layer)),
  )

  it.effect('shows them only to someone who handles work', () =>
    Effect.gen(function* () {
      expect(yield* Effect.flip(list(outsider))).toHaveProperty('_tag', 'StaffPermissionMissing')
    }).pipe(Effect.provide(layer)),
  )
})
