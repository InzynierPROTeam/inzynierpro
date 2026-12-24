import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { RecalledQuestionPosition } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { DateTime, Effect, Option } from 'effect'
import { examConfiguration, examRuntime, pathOf } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { WorkItemReader } from '../../application/ports/WorkItemReader.js'
import { WorkItemRepository } from '../../application/ports/WorkItemRepository.js'
import { WorkItemEvent } from '../../domain/WorkItemEvent.js'
import * as WorkItemFixtures from '../../testing/WorkItemFixtures.js'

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
          WorkItemEvent.StatusChanged({ itemId: id, status: 'in_progress' }),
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
          candidates: [],
          hasPublishedFix: false,
          hasActiveSuccessor: false,
        })
        expect(yield* lockItem(bystander)).toEqual(untouched)
        expect(
          yield* workItemRepository.lock(WorkItemId.make(yield* WorkItemFixtures.uuid)),
        ).toEqual(Option.none())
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

        expect((yield* lockItem(from)).sources).toEqual([kept])
        expect((yield* lockItem(to)).sources).toEqual([moved])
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

        const target = yield* WorkItemFixtures.createItem('task')

        yield* workItemRepository.save(
          [closed, open].map(itemId =>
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
        expect(yield* workItemRepository.lockLatestFix(revisionId)).toEqual(Option.none())

        yield* workItemRepository.save([
          WorkItemEvent.FixLinked({ itemId: open, type: 'written_question', revisionId, at }),
        ])

        expect(yield* workItemRepository.lockLatestFix(revisionId)).toEqual(Option.some(open))

        yield* workItemRepository.save([
          WorkItemEvent.FixPublished({ itemId: open, revisionId, at }),
          WorkItemEvent.Merged({ itemId: open, toItemId: target }),
        ])

        expect(yield* lockItem(open)).toMatchObject({ status: 'merged', hasPublishedFix: true })
        expect(yield* lockItem(target)).toMatchObject({ hasPublishedFix: true })
        expect(yield* workItemRepository.lockLatestFix(revisionId)).toEqual(Option.some(target))
        expect((yield* lockItem(closed)).hasActiveSuccessor).toBe(false)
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
