import { expect, it } from '@effect/vitest'
import {
  OralSubcategoryId,
  topicOralCategory,
} from '@inzpro/domain/modules/learning-content/oral-question-category'
import { Effect, Layer, Option } from 'effect'
import { OralCategoryTree } from '~backend/modules/learning-content/public.js'
import * as fix from '~backend/modules/learning-content/testing/EditingStubs.js'
import { QualificationDirectory } from '~backend/modules/qualifications/public.js'

import type { CategoryReview } from '../domain/CategoryReview.js'
import { idOf } from '../testing/WorkItemSamples.js'
import * as ApproveCategoryReviewCommand from './ApproveCategoryReviewCommand.js'
import { CandidateReader } from './ports/CandidateReader.js'
import { CandidateRepository } from './ports/CandidateRepository.js'
import { WorkItems } from './WorkItems.js'

it.effect(
  'merges renamed imports and appends children in the reviewed order with stable mappings',
  () =>
    Effect.gen(function* () {
      const recorder = fix.makeRecorder()

      const roots: CategoryReview['roots'] = [idOf(1), idOf(2)].map(id => ({
        id,
        name: 'Nowe',
        kind: topicOralCategory,
        documentId: Option.none(),
        documentTitle: Option.none(),
        pathIds: [],
      }))

      const children = [
        { id: idOf(3), categoryId: idOf(1), name: 'A' },
        { id: idOf(4), categoryId: idOf(2), name: 'B' },
      ]

      const result = yield* ApproveCategoryReviewCommand.execute({
        actorId: fix.actorId,
        id: idOf(5),
        payload: {
          roots: roots.map(root => ({ ...root, targetId: Option.none() })),
          children: children.toReversed().map(child => ({ ...child, targetId: Option.none() })),
        },
      }).pipe(
        Effect.provide(
          Layer.mergeAll(
            recorder.staff(),
            Layer.mock(QualificationDirectory)({ paths: Effect.succeed([]) }),
            Layer.mock(WorkItems)({}),
            Layer.mock(CandidateRepository)({
              lockReview: () => Effect.void,
              approve: () => recorder.note('approved'),
            }),
            Layer.mock(CandidateReader)({
              categoryReview: () =>
                Effect.succeedSome({
                  workItemId: Option.none(),
                  description: Option.none(),
                  review: { roots, children, mappings: Option.none() },
                }),
            }),
            Layer.mock(OralCategoryTree)({
              categories: Effect.succeed([]),
              topic: () => recorder.note('root').pipe(Effect.as({ id: fix.categoryId })),
              assign: () => Effect.void,
              child: (_, name) =>
                recorder
                  .note(name)
                  .pipe(
                    Effect.as({ id: OralSubcategoryId.make(name === 'B' ? idOf(6) : idOf(7)) }),
                  ),
            }),
          ),
        ),
      )

      expect(result.categories).toEqual({ [idOf(1)]: fix.categoryId, [idOf(2)]: fix.categoryId })
      expect(result.subcategories).toEqual({ [idOf(3)]: idOf(7), [idOf(4)]: idOf(6) })
      expect(recorder.entries.slice(2, 6)).toEqual(['root', 'B', 'A', 'approved'])
    }),
)
