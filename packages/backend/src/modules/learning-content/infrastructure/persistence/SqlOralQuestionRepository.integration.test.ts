import { expect } from '@effect/vitest'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import {
  moveBefore,
  OralCategoryPosition,
  OralRegionalLinkId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { DateTime, Effect, Layer, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { contentRuleStatements } from '~backend/testing/ContentRuleStatements.js'
import { examConfiguration, otherExamConfiguration, pathOf } from '~backend/testing/ExamContent.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'

import { OralQuestionRepository } from '../../application/ports/OralQuestionRepository.js'
import * as OralQuestionOrderPolicy from '../../domain/OralQuestionOrderPolicy.js'
import * as Editors from '../../testing/Editors.js'
import { LearningContentRepository } from '../../testing/LearningContentFixtureWrites.js'
import * as SqlOralQuestionRepository from './SqlOralQuestionRepository.js'

const districtChamberId = DistrictChamberId.make('51000000-0000-7000-8000-000000000001')
const otherDistrictChamberId = DistrictChamberId.make('51000000-0000-7000-8000-000000000002')

const subjects = SqlOralQuestionRepository.layer.pipe(Layer.provideMerge(Editors.editingRuntime))

const categoryWithDrafts = Effect.fnUntraced(function* (bodies: ReadonlyArray<string>) {
  const oralQuestionRepository = yield* OralQuestionRepository
  const transaction = yield* Transaction
  const { userId: authorId } = yield* Editors.editor
  const pathId = yield* pathOf(examConfiguration)
  const categoryId = yield* Editors.oralCategoryOn(pathId)

  const drafts = yield* Effect.forEach(bodies, body =>
    transaction.run(
      oralQuestionRepository.createQuestion({
        categoryId,
        authorId,
        content: Editors.oralContent(body),
        origin: 'manual',
        changeKind: 'initial',
      }),
    ),
  )

  return { authorId, pathId, categoryId, drafts }
})

integration('SqlOralQuestionRepository', shared => {
  shared.layer(subjects)(it => {
    it.effect('saves, publishes, copies and withdraws revisions', () =>
      Effect.gen(function* () {
        const oralQuestionRepository = yield* OralQuestionRepository
        const transaction = yield* Transaction
        const { authorId, categoryId, drafts } = yield* categoryWithDrafts(['Pytanie'])
        const { questionId, revisionId, version } = drafts[0]!

        expect(yield* transaction.run(oralQuestionRepository.lockCategory(categoryId))).toBe(true)
        expect(
          yield* transaction.run(oralQuestionRepository.lockQuestionCategory(questionId)),
        ).toBe(true)

        const saved = yield* transaction.run(
          oralQuestionRepository.saveDraft(revisionId, Editors.oralContent('Poprawione')),
        )

        yield* oralQuestionRepository.recordVerification(revisionId, {
          verifierId: authorId,
          verifiedAt: DateTime.makeUnsafe('2026-12-01T10:00:00.000Z'),
          expertReasoning: Option.some('Uzasadnienie'),
        })

        const content = yield* oralQuestionRepository.publishableContent(revisionId)

        yield* transaction.run(
          oralQuestionRepository.publishDraft({
            questionId,
            revisionId,
            changeKind: 'initial',
            substantiveRevisionId: revisionId,
          }),
        )

        const copy = yield* transaction.run(
          oralQuestionRepository.copyRevisionToDraft({
            questionId,
            sourceRevisionId: revisionId,
            authorId,
            origin: 'manual',
          }),
        )

        yield* oralQuestionRepository.discardDraft(copy.revisionId)
        yield* oralQuestionRepository.withdrawRevision({ revisionId, reason: 'Błąd' })

        expect(saved).toBeGreaterThan(version)
        expect(Option.isSome(content)).toBe(true)
        expect(yield* oralQuestionRepository.essentialReferences(revisionId)).toEqual([])
        expect(
          yield* oralQuestionRepository.revisionPublication(questionId, revisionId),
        ).toMatchObject(Option.some({ published: true, withdrawn: true }))
        expect(
          Option.getOrThrow(yield* oralQuestionRepository.lockQuestion(questionId)),
        ).toMatchObject({ published: true, withdrawn: true, draft: Option.none() })
      }),
    )

    it.effect('orders, assigns and removes only the questions asked for', () =>
      Effect.gen(function* () {
        const oralQuestionRepository = yield* OralQuestionRepository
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
          oralQuestionRepository.moveQuestion({ id: second!, categoryId }, Option.getOrThrow(move)),
        )

        expect(moved).toHaveLength(2)
        expect(moved).toEqual(
          expect.arrayContaining([
            { id: second, previousPosition: 2, position: 1 },
            { id: first, previousPosition: 1, position: 2 },
          ]),
        )

        yield* oralQuestionRepository.assignPaths(first!, categoryId, [pathId, otherPathId])
        yield* oralQuestionRepository.assignPaths(second!, categoryId, [pathId])
        yield* oralQuestionRepository.addStructureChange({
          questionId: first!,
          actorId: authorId,
          changedAt: DateTime.makeUnsafe('2026-12-01T10:00:00.000Z'),
          kind: 'path_added',
          label: 'Ścieżka',
        })
        yield* oralQuestionRepository.unassignPaths(first!, [pathId])
        yield* transaction.run(oralQuestionRepository.removeUnpublishedQuestion(third!))

        expect(yield* oralQuestionRepository.pathIdsWithCategory(categoryId)).toEqual(
          expect.arrayContaining([pathId, otherPathId]),
        )
        expect(yield* oralQuestionRepository.pathNames([pathId])).toMatchObject([{ pathId }])
        expect(yield* oralQuestionRepository.assignedPathIds(first!)).toEqual([otherPathId])
        expect(yield* oralQuestionRepository.assignedPathIds(second!)).toEqual([pathId])
        expect(yield* oralQuestionRepository.lockQuestion(third!)).toEqual(Option.none())
        expect(Option.isSome(yield* oralQuestionRepository.lockQuestion(first!))).toBe(true)
      }),
    )

    it.effect('links a chamber once per source and removes that link', () =>
      Effect.gen(function* () {
        const oralQuestionRepository = yield* OralQuestionRepository
        const { drafts } = yield* categoryWithDrafts(['Regionalne'])
        const questionId = drafts[0]!.questionId

        const link = {
          questionId,
          districtChamberId,
          recalledSetId: Option.none(),
          sourceKind: Option.none(),
        }

        const before = yield* oralQuestionRepository.regionalLinkContext(link)

        yield* oralQuestionRepository.addRegionalLink(link)

        const linked = yield* oralQuestionRepository.regionalLinkContext(link)

        const otherChamber = yield* oralQuestionRepository.regionalLinkContext({
          ...link,
          districtChamberId: otherDistrictChamberId,
        })

        const otherKind = yield* oralQuestionRepository.regionalLinkContext({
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

          return yield* oralQuestionRepository.regionalLinkContext({
            ...link,
            recalledSetId: Option.some(set.id),
          })
        })

        const refused = yield* Effect.flip(oralQuestionRepository.addRegionalLink(link))

        const absent = yield* oralQuestionRepository.removeRegionalLink(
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

    it.effect('holds a locked question and its category against a second writer', () =>
      Effect.gen(function* () {
        const oralQuestionRepository = yield* OralQuestionRepository
        const transaction = yield* Transaction
        const { drafts } = yield* categoryWithDrafts(['Blokowane'])
        const { questionId } = drafts[0]!
        const lockQuestion = oralQuestionRepository.lockQuestion(questionId)
        const lockCategory = oralQuestionRepository.lockQuestionCategory(questionId)

        const [first, second] = yield* overlap(lockQuestion, transaction.run(lockQuestion))
        const held = yield* overlap(lockCategory, transaction.run(lockCategory))

        expect(second).toEqual(first)
        expect(held).toEqual([true, true])
      }),
    )

    it.effect('holds a locked category against a second writer', () =>
      Effect.gen(function* () {
        const oralQuestionRepository = yield* OralQuestionRepository
        const transaction = yield* Transaction
        const { categoryId } = yield* categoryWithDrafts([])
        const lock = oralQuestionRepository.lockCategory(categoryId)

        const [first, second] = yield* overlap(lock, transaction.run(lock))

        expect([first, second]).toEqual([true, true])
      }),
    )
  })
})
