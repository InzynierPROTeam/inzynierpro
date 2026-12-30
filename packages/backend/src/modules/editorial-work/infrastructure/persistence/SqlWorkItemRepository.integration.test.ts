import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { RecalledQuestionPosition } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { examConfiguration, examRuntime, pathOf } from '~backend/testing/ExamContent.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'

import { WorkItemReader } from '../../application/ports/WorkItemReader.js'
import { WorkItemRepository } from '../../application/ports/WorkItemRepository.js'
import { WorkItemEvent } from '../../domain/WorkItemEvent.js'
import * as WorkItemFixtures from '../../testing/WorkItemFixtures.js'
import { recalledMaterial } from '../../testing/WorkItemSamples.js'

const at = DateTime.makeUnsafe('2026-11-13T08:00:00.000Z')

const lockItem = Effect.fnUntraced(function* (id: WorkItemId) {
  const workItemRepository = yield* WorkItemRepository

  return Option.getOrThrow(yield* workItemRepository.lock(id))
})

integration('SqlWorkItemRepository', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('saves each change and reads the item back as decided', () =>
      Effect.gen(function* () {
        const workItemRepository = yield* WorkItemRepository
        const { userId } = yield* WorkItemFixtures.handlerVisitor
        const pathId = yield* pathOf(examConfiguration)
        const questionId = yield* WorkItemFixtures.uuid

        const id = yield* WorkItemFixtures.createItem('question_issue', {
          questionId: Option.some(questionId),
        })

        const bystander = yield* WorkItemFixtures.createItem('app_issue')
        const question = { type: 'written_question', targetId: questionId } as const

        const source = {
          type: 'question_report',
          id: yield* WorkItemFixtures.uuid,
          question: Option.some(question),
        } as const

        const untouched = yield* lockItem(bystander)

        yield* workItemRepository.save([
          WorkItemEvent.TargetAdded({ itemId: id, target: question }),
          WorkItemEvent.SourceAttached({ itemId: id, source, pathId: Option.some(pathId) }),
          WorkItemEvent.Assigned({ itemId: id, assigneeId: Option.some(userId) }),
          WorkItemEvent.Prioritized({ itemId: id, priority: 'urgent' }),
          WorkItemEvent.StatusChanged({ itemId: id, status: 'in_progress', reason: Option.none() }),
        ])
        yield* workItemRepository.lockTargetsOf(id)
        yield* workItemRepository.lockTarget(questionId)

        expect(yield* lockItem(id)).toEqual({
          id,
          kind: 'question_issue',
          status: 'in_progress',
          priority: 'urgent',
          assigneeId: Option.some(userId),
          targets: [question],
          sources: [source],
          unattached: [],
          candidates: [],
          hasPublishedFix: false,
          hasPublishedOwnFix: false,
          hasActiveSuccessor: false,
        })
        expect(yield* lockItem(bystander)).toEqual(untouched)
        expect(
          yield* workItemRepository.lock(WorkItemId.make(yield* WorkItemFixtures.uuid)),
        ).toEqual(Option.none())
      }),
    )

    it.effect('makes a second command wait for the row of the item', () =>
      Effect.gen(function* () {
        const workItemRepository = yield* WorkItemRepository
        const transaction = yield* Transaction
        const id = yield* WorkItemFixtures.createItem('app_issue')
        const lock = workItemRepository.lock(id)

        const [first, second] = yield* overlap(lock, transaction.run(lock))

        expect(second).toEqual(first)
      }),
    )

    it.effect('locks the latest issue of a question and the reviews of an edition', () =>
      Effect.gen(function* () {
        const workItemRepository = yield* WorkItemRepository
        const transaction = yield* Transaction
        const questionId = yield* WorkItemFixtures.uuid
        const editionId = DocumentEditionId.make(yield* WorkItemFixtures.uuid)

        const issue = yield* WorkItemFixtures.createItem('question_issue', {
          questionId: Option.some(questionId),
        })

        const review = yield* WorkItemFixtures.createItem('edition_review')

        yield* workItemRepository.save([
          WorkItemEvent.TargetAdded({
            itemId: issue,
            target: { type: 'written_question', targetId: questionId },
          }),
          WorkItemEvent.TargetAdded({
            itemId: review,
            target: { type: 'document_edition', targetId: editionId },
          }),
        ])

        yield* overlap(
          workItemRepository.lockLatestIssue(questionId),
          transaction.run(workItemRepository.lock(issue)),
        )

        const [reviews] = yield* overlap(
          workItemRepository.lockEditionReviews(editionId),
          transaction.run(workItemRepository.lock(review)),
        )

        expect(reviews).toEqual([review])
      }),
    )

    it.effect('moves and detaches only the named source', () =>
      Effect.gen(function* () {
        const workItemRepository = yield* WorkItemRepository

        const [from, to] = [
          yield* WorkItemFixtures.createItem('app_issue'),
          yield* WorkItemFixtures.createItem('app_issue'),
        ]

        const newSource = Effect.map(WorkItemFixtures.uuid, id => ({
          type: 'app_report' as const,
          id,
          question: Option.none(),
        }))

        const [moved, detached, kept] = [yield* newSource, yield* newSource, yield* newSource]

        yield* workItemRepository.save(
          [moved, detached, kept].map(source =>
            WorkItemEvent.SourceAttached({ itemId: from, source, pathId: Option.none() }),
          ),
        )
        yield* workItemRepository.save([
          WorkItemEvent.SourceMoved({ itemId: from, toItemId: to, source: moved }),
          WorkItemEvent.SourceDetached({ itemId: from, sourceId: detached.id }),
        ])

        expect(yield* lockItem(from)).toMatchObject({
          sources: [kept],
          unattached: [{ type: 'app_report', id: detached.id }],
        })
        expect(yield* lockItem(to)).toMatchObject({ sources: [moved], unattached: [] })
      }),
    )

    it.effect('carries the detached sources of a merged item, and no others, to its target', () =>
      Effect.gen(function* () {
        const workItemRepository = yield* WorkItemRepository

        const [merged, into, bystander] = [
          yield* WorkItemFixtures.createItem('app_issue'),
          yield* WorkItemFixtures.createItem('app_issue'),
          yield* WorkItemFixtures.createItem('app_issue'),
        ]

        const detach = Effect.fnUntraced(function* (itemId: WorkItemId) {
          const id = yield* WorkItemFixtures.uuid

          yield* workItemRepository.save([
            WorkItemEvent.SourceAttached({
              itemId,
              source: { type: 'app_report', id, question: Option.none() },
              pathId: Option.none(),
            }),
            WorkItemEvent.SourceDetached({ itemId, sourceId: id }),
          ])

          return { type: 'app_report' as const, id }
        })

        const [carried, kept] = [yield* detach(merged), yield* detach(bystander)]

        yield* workItemRepository.save([WorkItemEvent.Merged({ itemId: merged, toItemId: into })])

        expect((yield* lockItem(merged)).unattached).toEqual([])
        expect((yield* lockItem(into)).unattached).toEqual([carried])
        expect((yield* lockItem(bystander)).unattached).toEqual([kept])
      }),
    )

    it.effect('stores the submissions a check lists on that item only, as unattached', () =>
      Effect.gen(function* () {
        const workItemRepository = yield* WorkItemRepository

        const [check, bystander] = [
          yield* WorkItemFixtures.createItem('personal_data_check'),
          yield* WorkItemFixtures.createItem('personal_data_check'),
        ]

        const id = yield* WorkItemFixtures.uuid

        yield* workItemRepository.addCheckedSources(check, [
          { type: 'app_report', id, pathId: Option.none() },
        ])

        expect(yield* lockItem(check)).toMatchObject({
          sources: [],
          unattached: [{ type: 'app_report', id }],
        })
        expect((yield* lockItem(bystander)).unattached).toEqual([])
      }),
    )

    it.effect('finds the latest issue and fix, and keeps fixes through a merge', () =>
      Effect.gen(function* () {
        const workItemRepository = yield* WorkItemRepository
        const questionId = yield* WorkItemFixtures.uuid
        const revisionId = yield* WorkItemFixtures.uuid
        const question = Option.some(questionId)

        const closed = yield* WorkItemFixtures.createItem('question_issue', {
          status: 'done',
          questionId: question,
        })

        const open = yield* WorkItemFixtures.createItem('question_issue', {
          questionId: question,
          previousId: Option.some(closed),
        })

        const closedLater = yield* WorkItemFixtures.createItem('question_issue', {
          status: 'dismissed',
          questionId: question,
        })

        const bystander = yield* WorkItemFixtures.createItem('app_issue')
        const bystanderRevisionId = yield* WorkItemFixtures.uuid
        const target = yield* WorkItemFixtures.createItem('task')

        yield* workItemRepository.save(
          [revisionId, bystanderRevisionId].map(linked =>
            WorkItemEvent.FixLinked({
              itemId: bystander,
              type: 'written_question',
              revisionId: linked,
              at: DateTime.subtract(at, { hours: 1 }),
            }),
          ),
        )

        yield* workItemRepository.save(
          [closed, open, closedLater].map(itemId =>
            WorkItemEvent.TargetAdded({
              itemId,
              target: { type: 'written_question', targetId: questionId },
            }),
          ),
        )

        expect(yield* workItemRepository.lockLatestIssue(questionId)).toEqual(
          Option.some({ id: open, status: 'open' }),
        )
        expect((yield* lockItem(closed)).hasActiveSuccessor).toBe(true)

        const settledQuestionId = yield* WorkItemFixtures.uuid

        const settled = yield* Effect.forEach(['done', 'dismissed'] as const, status =>
          WorkItemFixtures.createItem('question_issue', {
            status,
            questionId: Option.some(settledQuestionId),
          }),
        )

        yield* workItemRepository.save(
          settled.map(itemId =>
            WorkItemEvent.TargetAdded({
              itemId,
              target: { type: 'written_question', targetId: settledQuestionId },
            }),
          ),
        )

        expect(yield* workItemRepository.lockLatestIssue(settledQuestionId)).toEqual(
          Option.some({ id: settled[1], status: 'dismissed' }),
        )
        expect(yield* workItemRepository.findFixLinks(revisionId)).toEqual([bystander])

        yield* workItemRepository.save([
          WorkItemEvent.FixLinked({ itemId: open, type: 'written_question', revisionId, at }),
        ])

        expect(yield* workItemRepository.findFixLinks(revisionId)).toEqual([open, bystander])

        yield* workItemRepository.save([
          WorkItemEvent.FixPublished({ itemId: open, revisionId, at }),
          WorkItemEvent.Merged({ itemId: open, toItemId: target }),
        ])

        expect(yield* lockItem(open)).toMatchObject({ status: 'merged', hasPublishedFix: true })
        expect(yield* lockItem(target)).toMatchObject({ hasPublishedFix: true })
        expect(yield* workItemRepository.findFixLinks(revisionId)).toEqual([
          target,
          open,
          bystander,
        ])
        expect(yield* workItemRepository.findFixLinks(bystanderRevisionId)).toEqual([bystander])
        expect((yield* lockItem(bystander)).hasPublishedFix).toBe(false)
        expect((yield* lockItem(closed)).hasActiveSuccessor).toBe(false)

        yield* workItemRepository.save([
          WorkItemEvent.FixLinked({
            itemId: bystander,
            type: 'written_question',
            revisionId,
            at: DateTime.add(at, { hours: 1 }),
          }),
        ])

        expect(yield* workItemRepository.findFixLinks(revisionId)).toEqual([
          bystander,
          target,
          open,
        ])
      }),
    )

    it.effect('finds the active items about a question, by target or by attached report', () =>
      Effect.gen(function* () {
        const workItemRepository = yield* WorkItemRepository
        const pathId = yield* pathOf(examConfiguration)
        const questionId = yield* WorkItemFixtures.uuid
        const question = { type: 'written_question', targetId: questionId } as const

        const targeting = yield* WorkItemFixtures.createItem('reference_check')
        const reported = yield* WorkItemFixtures.createItem('task')
        const closed = yield* WorkItemFixtures.createItem('task', { status: 'done' })
        const unrelated = yield* WorkItemFixtures.createItem('task')

        yield* workItemRepository.save([
          WorkItemEvent.TargetAdded({ itemId: targeting, target: question }),
          WorkItemEvent.TargetAdded({ itemId: closed, target: question }),
          WorkItemEvent.TargetAdded({
            itemId: unrelated,
            target: { type: 'written_question', targetId: yield* WorkItemFixtures.uuid },
          }),
          WorkItemEvent.SourceAttached({
            itemId: reported,
            source: {
              type: 'question_report',
              id: yield* WorkItemFixtures.uuid,
              question: Option.some(question),
            },
            pathId: Option.some(pathId),
          }),
        ])

        expect(yield* workItemRepository.findActiveItemsAbout(questionId)).toEqual([
          targeting,
          reported,
        ])
      }),
    )

    it.effect('records a published fix also on an item that was never linked to it', () =>
      Effect.gen(function* () {
        const workItemRepository = yield* WorkItemRepository
        const workItemReader = yield* WorkItemReader
        const revisionId = yield* WorkItemFixtures.uuid
        const id = yield* WorkItemFixtures.createItem('task')

        yield* workItemRepository.save([WorkItemEvent.FixPublished({ itemId: id, revisionId, at })])

        expect(yield* lockItem(id)).toMatchObject({
          hasPublishedFix: true,
          hasPublishedOwnFix: false,
        })
        expect(yield* workItemRepository.findFixLinks(revisionId)).toEqual([])
        expect(Option.getOrThrow(yield* workItemReader.find(id)).resolvingRevisionId).toEqual(
          Option.some(revisionId),
        )
      }),
    )

    it.effect('tells a published fix an item started from one only recorded on it', () =>
      Effect.gen(function* () {
        const workItemRepository = yield* WorkItemRepository
        const revisionId = yield* WorkItemFixtures.uuid
        const id = yield* WorkItemFixtures.createItem('reference_check')

        yield* workItemRepository.save([
          WorkItemEvent.FixLinked({ itemId: id, type: 'written_question', revisionId, at }),
        ])

        expect(yield* lockItem(id)).toMatchObject({
          hasPublishedFix: false,
          hasPublishedOwnFix: false,
        })

        yield* workItemRepository.save([
          WorkItemEvent.FixPublished({ itemId: id, revisionId, at }),
          WorkItemEvent.FixPublished({
            itemId: id,
            revisionId: yield* WorkItemFixtures.uuid,
            at: DateTime.add(at, { hours: 1 }),
          }),
        ])

        expect(yield* lockItem(id)).toMatchObject({
          hasPublishedFix: true,
          hasPublishedOwnFix: true,
        })
        expect(yield* workItemRepository.findFixLinks(revisionId)).toEqual([id])
      }),
    )

    it.effect('finds the issue a question was merged into', () =>
      Effect.gen(function* () {
        const workItemRepository = yield* WorkItemRepository
        const [first, second] = [yield* WorkItemFixtures.uuid, yield* WorkItemFixtures.uuid]

        const issueOf = Effect.fnUntraced(function* (questionId: typeof first) {
          const itemId = yield* WorkItemFixtures.createItem('question_issue', {
            questionId: Option.some(questionId),
          })

          yield* workItemRepository.save([
            WorkItemEvent.TargetAdded({
              itemId,
              target: { type: 'written_question', targetId: questionId },
            }),
          ])

          return itemId
        })

        const from = yield* issueOf(first)
        const into = yield* issueOf(second)

        yield* workItemRepository.save([
          WorkItemEvent.TargetAdded({
            itemId: into,
            target: { type: 'written_question', targetId: first },
          }),
          WorkItemEvent.Merged({ itemId: from, toItemId: into }),
        ])

        expect(yield* workItemRepository.lockLatestIssue(first)).toEqual(
          Option.some({ id: into, status: 'open' }),
        )
      }),
    )

    it.effect('knows the review of a build and locks the open reviews of an edition', () =>
      Effect.gen(function* () {
        const workItemRepository = yield* WorkItemRepository
        const editionId = DocumentEditionId.make(yield* WorkItemFixtures.uuid)
        const buildId = EliBuildId.make(yield* WorkItemFixtures.uuid)
        const open = yield* WorkItemFixtures.createItem('edition_review')
        const done = yield* WorkItemFixtures.createItem('edition_review', { status: 'done' })

        yield* workItemRepository.save(
          [open, done].map(itemId =>
            WorkItemEvent.TargetAdded({
              itemId,
              target: { type: 'document_edition', targetId: editionId },
            }),
          ),
        )

        expect(yield* workItemRepository.hasBuildReview(buildId)).toBe(false)

        yield* workItemRepository.addBuildSource(open, buildId)

        expect(yield* workItemRepository.hasBuildReview(buildId)).toBe(true)
        expect(yield* workItemRepository.lockEditionReviews(editionId)).toEqual([open])
      }),
    )

    it.effect('keeps the latest assessment of a recalled question', () =>
      Effect.gen(function* () {
        const workItemRepository = yield* WorkItemRepository
        const workItemReader = yield* WorkItemReader
        const { userId } = yield* WorkItemFixtures.handlerVisitor
        const { setId } = yield* WorkItemFixtures.submittedRecalledSet
        const position = RecalledQuestionPosition.make(1)

        const [item] = (yield* workItemReader.list(userId, {
          sourceId: setId,
          limit: PageLimit.make(1),
        })).data

        const itemId = Option.getOrThrow(Option.fromUndefinedOr(item)).id

        const assess = (assessment: 'candidate' | 'unusable') =>
          workItemRepository.save([
            WorkItemEvent.RecallAssessed({
              recall: recalledMaterial,
              itemId,
              sourceId: setId,
              position,
              assessment,
              questionId: Option.none(),
            }),
          ])

        yield* assess('candidate')

        expect((yield* lockItem(itemId)).candidates).toEqual([{ sourceId: setId, position }])

        yield* assess('unusable')

        expect((yield* lockItem(itemId)).candidates).toEqual([])
      }),
    )
  })
})
