import { expect } from '@effect/vitest'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import {
  moveBefore,
  OralCategoryPosition,
  OralRegionalLinkId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { DateTime, Effect, Layer, Option } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { contentRuleStatements } from '~backend/testing/ContentRuleStatements.js'
import { examConfiguration, otherExamConfiguration, pathOf } from '~backend/testing/ExamContent.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'

import { OralQuestionRepository } from '../../../application/ports/OralQuestionRepository.js'
import { OralQuestionStructureRepository } from '../../../application/ports/OralQuestionStructureRepository.js'
import * as OralQuestionOrderPolicy from '../../../domain/OralQuestionOrderPolicy.js'
import * as Editors from '../../../testing/Editors.js'
import { LearningContentRepository } from '../../../testing/LearningContentFixtureWrites.js'
import { categoryWithDrafts } from '../../../testing/OralCategoryDrafts.js'
import * as SqlOralQuestionRepository from './SqlOralQuestionRepository.js'
import * as SqlOralQuestionStructureRepository from './SqlOralQuestionStructureRepository.js'

const districtChamberId = DistrictChamberId.make('51000000-0000-7000-8000-000000000001')
const otherDistrictChamberId = DistrictChamberId.make('51000000-0000-7000-8000-000000000002')

const subjects = Layer.merge(
  SqlOralQuestionRepository.layer,
  SqlOralQuestionStructureRepository.layer,
).pipe(Layer.provideMerge(Editors.editingRuntime))

integration('SqlOralQuestionStructureRepository', shared => {
  shared.layer(subjects)(it => {
    it.effect('orders, assigns and removes only the questions asked for', () =>
      Effect.gen(function* () {
        const oralQuestionRepository = yield* OralQuestionRepository
        const oralQuestionStructureRepository = yield* OralQuestionStructureRepository
        const transaction = yield* Transaction

        const { authorId, pathId, categoryId, drafts } = yield* categoryWithDrafts([
          'Pierwsze',
          'Drugie',
          'Trzecie',
        ])

        const learningContentRepository = yield* LearningContentRepository
        const otherPathId = yield* pathOf(otherExamConfiguration)

        yield* learningContentRepository.attachOralCategory(
          otherPathId,
          categoryId,
          yield* learningContentRepository.nextOralCategoryPosition(otherPathId),
        )

        const [first, second, third] = drafts.map(draft => draft.questionId)

        const move = OralQuestionOrderPolicy.oralQuestionMove(
          OralCategoryPosition.make(2),
          OralCategoryPosition.make(1),
          moveBefore,
        )

        const moved = yield* transaction.run(
          oralQuestionStructureRepository.moveQuestion(
            { id: second!, categoryId },
            Option.getOrThrow(move),
          ),
        )

        expect(moved).toHaveLength(2)
        expect(moved).toEqual(
          expect.arrayContaining([
            { id: second, previousPosition: 2, position: 1 },
            { id: first, previousPosition: 1, position: 2 },
          ]),
        )

        yield* oralQuestionStructureRepository.assignPaths(first!, categoryId, [
          pathId,
          otherPathId,
        ])
        yield* oralQuestionStructureRepository.assignPaths(second!, categoryId, [pathId])
        yield* oralQuestionStructureRepository.addStructureChange({
          questionId: first!,
          actorId: authorId,
          changedAt: DateTime.makeUnsafe('2026-12-01T10:00:00.000Z'),
          kind: 'path_added',
          label: 'Ścieżka',
        })
        yield* oralQuestionStructureRepository.unassignPaths(first!, [pathId])
        yield* transaction.run(oralQuestionRepository.removeUnpublishedQuestion(third!))

        expect(yield* oralQuestionStructureRepository.pathIdsWithCategory(categoryId)).toEqual(
          expect.arrayContaining([pathId, otherPathId]),
        )
        expect(yield* oralQuestionStructureRepository.pathNames([pathId])).toMatchObject([
          { pathId },
        ])
        expect(yield* oralQuestionStructureRepository.assignedPathIds(first!)).toEqual([
          otherPathId,
        ])
        expect(yield* oralQuestionStructureRepository.assignedPathIds(second!)).toEqual([pathId])
        expect(yield* oralQuestionRepository.lockQuestion(third!)).toEqual(Option.none())
        expect(Option.isSome(yield* oralQuestionRepository.lockQuestion(first!))).toBe(true)
      }),
    )

    it.effect('links a chamber once per source and removes that link', () =>
      Effect.gen(function* () {
        const oralQuestionStructureRepository = yield* OralQuestionStructureRepository
        const { drafts } = yield* categoryWithDrafts(['Regionalne'])
        const questionId = drafts[0]!.questionId

        const link = {
          questionId,
          districtChamberId,
          recalledSetId: Option.none(),
          sourceKind: Option.none(),
        }

        const before = yield* oralQuestionStructureRepository.regionalLinkContext(link)

        yield* oralQuestionStructureRepository.addRegionalLink(link)

        const linked = yield* oralQuestionStructureRepository.regionalLinkContext(link)

        const otherChamber = yield* oralQuestionStructureRepository.regionalLinkContext({
          ...link,
          districtChamberId: otherDistrictChamberId,
        })

        const otherKind = yield* oralQuestionStructureRepository.regionalLinkContext({
          ...link,
          sourceKind: Option.some('recollection'),
        })

        const { pathId } = yield* categoryWithDrafts([])
        const statements = yield* contentRuleStatements

        const fromSet = Effect.fnUntraced(function* (examPart: 'written' | 'oral') {
          const set = yield* statements.addRecalledSet({
            pathId,
            examSessionId: examConfiguration.examSessionId,
            districtChamberId,
            examPart,
          })

          return yield* oralQuestionStructureRepository.regionalLinkContext({
            ...link,
            recalledSetId: Option.some(set.id),
          })
        })

        const refused = yield* Effect.flip(oralQuestionStructureRepository.addRegionalLink(link))

        const absent = yield* oralQuestionStructureRepository.removeRegionalLink(
          questionId,
          OralRegionalLinkId.make('60000000-0000-7000-8000-0000000000ff'),
        )

        expect(before).toMatchObject(Option.some({ alreadyLinked: false }))
        expect(linked).toMatchObject(Option.some({ alreadyLinked: true }))
        expect(otherChamber).toMatchObject(Option.some({ alreadyLinked: false }))
        expect(otherKind).toMatchObject(Option.some({ alreadyLinked: false }))
        expect(yield* fromSet('oral')).toMatchObject(
          Option.some({ validSource: true, alreadyLinked: false }),
        )
        expect(yield* fromSet('written')).toMatchObject(Option.some({ validSource: false }))
        expect(refused._tag).toBe('InfrastructureError')
        expect(absent).toEqual(Option.none())
      }),
    )

    it.effect('holds a locked category against a second writer', () =>
      Effect.gen(function* () {
        const oralQuestionStructureRepository = yield* OralQuestionStructureRepository
        const transaction = yield* Transaction
        const { categoryId } = yield* categoryWithDrafts([])
        const lock = oralQuestionStructureRepository.lockCategory(categoryId)

        const [first, second] = yield* overlap(lock, transaction.run(lock))

        expect([first, second]).toEqual([true, true])
      }),
    )
  })
})
