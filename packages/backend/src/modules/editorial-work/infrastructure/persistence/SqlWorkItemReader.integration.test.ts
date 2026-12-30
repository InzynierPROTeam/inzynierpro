import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { contentEditPermission, workItemsHandlePermission } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { RecalledQuestionPosition } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { DateTime, Effect, Option } from 'effect'
import { examConfiguration, examRuntime, pathOf } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'
import { setStaffAccess } from '~backend/testing/StaffVisitors.js'

import { WorkItemReader } from '../../application/ports/WorkItemReader.js'
import { WorkItemRepository } from '../../application/ports/WorkItemRepository.js'
import { WorkItemEvent } from '../../domain/WorkItemEvent.js'
import { historyOf } from '../../domain/WorkItemHistory.js'
import * as WorkItemFixtures from '../../testing/WorkItemFixtures.js'
import { recalledMaterial } from '../../testing/WorkItemSamples.js'

const anyValue: unknown = expect.anything()

const limit = PageLimit.make(10)

integration('SqlWorkItemReader', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('narrows the queue by status, kind, priority, path, source and assignee', () =>
      Effect.gen(function* () {
        const workItemRepository = yield* WorkItemRepository
        const workItemReader = yield* WorkItemReader
        const { userId } = yield* WorkItemFixtures.handlerVisitor
        const pathId = yield* pathOf(examConfiguration)
        const sourceId = yield* WorkItemFixtures.uuid
        const id = yield* WorkItemFixtures.createItem('app_issue')

        const colleague = yield* WorkItemFixtures.handlerVisitor
        const before = yield* workItemReader.counts(userId)

        yield* workItemRepository.save([
          WorkItemEvent.Assigned({
            itemId: yield* WorkItemFixtures.createItem('task'),
            assigneeId: Option.some(colleague.userId),
          }),
        ])

        yield* workItemRepository.save([
          WorkItemEvent.SourceAttached({
            itemId: id,
            source: { type: 'app_report', id: sourceId, question: Option.none() },
            pathId: Option.some(pathId),
          }),
        ])

        const found = (filter: Parameters<typeof workItemReader.list>[1]) =>
          workItemReader
            .list(userId, { sourceId, limit, ...filter })
            .pipe(Effect.map(page => page.data.map(item => item.id)))

        expect(
          yield* found({ status: 'active', kind: 'app_issue', priority: 'normal', pathId }),
        ).toEqual([id])
        expect(yield* found({ kind: 'task' })).toEqual([])
        expect(yield* found({ priority: 'urgent' })).toEqual([])
        expect(
          yield* found({ pathId: QualificationPathId.make(yield* WorkItemFixtures.uuid) }),
        ).toEqual([])
        expect(yield* found({ assignee: 'unassigned' })).toEqual([id])
        expect(yield* found({ assignee: 'me' })).toEqual([])

        yield* workItemRepository.save([
          WorkItemEvent.Assigned({ itemId: id, assigneeId: Option.some(userId) }),
          WorkItemEvent.StatusChanged({ itemId: id, status: 'in_progress', reason: Option.none() }),
        ])

        expect(yield* found({ status: 'active' })).toEqual([id])
        expect(yield* found({ assignee: 'unassigned' })).toEqual([])
        expect(yield* found({ assignee: 'me' })).toEqual([id])
        expect(yield* found({ assignee: userId })).toEqual([id])
        expect((yield* workItemReader.counts(userId)).mine).toBe(before.mine + 1)

        yield* setStaffAccess(userId, { role: staffRole, permissions: [contentEditPermission] })

        expect(Option.getOrThrow(yield* workItemReader.find(id))).toMatchObject({
          assigneeId: Option.some(userId),
          needsReassignment: true,
        })

        yield* setStaffAccess(userId, {
          role: staffRole,
          permissions: [workItemsHandlePermission],
        })
        expect(Option.getOrThrow(yield* workItemReader.find(id))).toMatchObject({
          id,
          assigneeId: Option.some(userId),
          needsReassignment: false,
          submissionCount: 1,
          mergedInto: Option.none(),
        })

        yield* workItemRepository.save([
          WorkItemEvent.StatusChanged({ itemId: id, status: 'dismissed', reason: Option.none() }),
        ])

        expect(yield* found({ status: 'active' })).toEqual([])
        expect(yield* found({ status: 'dismissed' })).toEqual([id])
        expect((yield* workItemReader.counts(userId)).mine).toBe(before.mine)
      }),
    )

    it.effect('offers the members and paths that work can be narrowed by', () =>
      Effect.gen(function* () {
        const workItemRepository = yield* WorkItemRepository
        const workItemReader = yield* WorkItemReader
        const { client, userId } = yield* WorkItemFixtures.handlerVisitor
        const pathId = yield* pathOf(examConfiguration)

        yield* workItemRepository.save([
          WorkItemEvent.SourceAttached({
            itemId: yield* WorkItemFixtures.createItem('app_issue'),
            source: {
              type: 'app_report',
              id: yield* WorkItemFixtures.uuid,
              question: Option.none(),
            },
            pathId: Option.some(pathId),
          }),
        ])

        const members = yield* workItemReader.assignees({ id: userId, limit })
        const paths = yield* workItemReader.paths({ id: pathId, limit })

        expect(members.data.map(member => member.id)).toEqual([userId])
        expect(paths.data.map(path => path.id)).toEqual([pathId])

        yield* client.AccountDeletion.DeleteAccount()

        expect((yield* workItemReader.assignees({ id: userId, limit })).data).toEqual([])
      }),
    )

    it.effect('reads the history, targets, sources and review links of one item', () =>
      Effect.gen(function* () {
        const workItemRepository = yield* WorkItemRepository
        const workItemReader = yield* WorkItemReader
        const { userId } = yield* WorkItemFixtures.handlerVisitor

        const [id, other] = [
          yield* WorkItemFixtures.createItem('edition_review'),
          yield* WorkItemFixtures.createItem('task'),
        ]

        const editionId = DocumentEditionId.make(yield* WorkItemFixtures.uuid)
        const buildId = EliBuildId.make(yield* WorkItemFixtures.uuid)
        const sourceId = yield* WorkItemFixtures.uuid
        const target = { type: 'written_question', targetId: yield* WorkItemFixtures.uuid } as const

        yield* workItemRepository.save([
          WorkItemEvent.TargetAdded({
            itemId: id,
            target: { type: 'document_edition', targetId: editionId },
          }),
          WorkItemEvent.TargetAdded({ itemId: other, target }),
          WorkItemEvent.TargetAdded({
            itemId: yield* WorkItemFixtures.createItem('task'),
            target: { type: 'written_question', targetId: yield* WorkItemFixtures.uuid },
          }),
          WorkItemEvent.SourceAttached({
            itemId: other,
            source: { type: 'app_report', id: sourceId, question: Option.none() },
            pathId: Option.none(),
          }),
        ])
        yield* workItemRepository.addBuildSource(id, buildId)
        yield* workItemRepository.addHistoryEvents(Option.some(userId), [
          ...historyOf(WorkItemEvent.NoteAdded({ itemId: id, note: 'Pierwsza.' })),
          ...historyOf(
            WorkItemEvent.StatusChanged({
              itemId: id,
              status: 'dismissed',
              reason: Option.some('Duplikat.'),
            }),
          ),
          ...historyOf(WorkItemEvent.Assigned({ itemId: id, assigneeId: Option.some(userId) })),
        ])

        const history = yield* workItemReader.history(id, { limit })

        expect(history.meta.total).toBe(3)
        expect(history.data.map(entry => entry.kind).toSorted()).toEqual([
          'assignment',
          'note',
          'status',
        ])
        expect(history.data.find(entry => entry.kind === 'status')?.reason).toEqual(
          Option.some('Duplikat.'),
        )
        expect(history.data.every(entry => Option.isSome(entry.actor))).toBe(true)
        expect((yield* workItemReader.history(other, { limit })).data).toEqual([])
        expect((yield* workItemReader.targets(other, { limit })).data).toEqual([target])
        expect((yield* workItemReader.targets(other, { limit, targetId: editionId })).data).toEqual(
          [],
        )

        expect((yield* workItemReader.sources(id, { limit })).data).toEqual([])
        expect((yield* workItemReader.sources(other, { limit })).data).toEqual([
          { type: 'app_report', id: sourceId, path: Option.none(), attached: true },
        ])
        expect(yield* workItemReader.editionReview(id)).toEqual(Option.some({ editionId, buildId }))
        expect(yield* workItemReader.editionReview(other)).toEqual(Option.none())

        const revisionId = yield* WorkItemFixtures.uuid
        const at = DateTime.makeUnsafe('2026-11-13T08:00:00.000Z')

        yield* workItemRepository.save([
          WorkItemEvent.FixLinked({ itemId: id, type: 'written_question', revisionId, at }),
          WorkItemEvent.FixPublished({ itemId: id, revisionId, at }),
        ])

        const laterRevisionId = yield* WorkItemFixtures.uuid
        const unpublishedRevisionId = yield* WorkItemFixtures.uuid
        const later = DateTime.add(at, { hours: 1 })

        yield* workItemRepository.save([
          WorkItemEvent.FixLinked({
            itemId: id,
            type: 'written_question',
            revisionId: laterRevisionId,
            at,
          }),
          WorkItemEvent.FixPublished({ itemId: id, revisionId: laterRevisionId, at: later }),
          WorkItemEvent.FixLinked({
            itemId: id,
            type: 'written_question',
            revisionId: unpublishedRevisionId,
            at: later,
          }),
          WorkItemEvent.FixLinked({
            itemId: other,
            type: 'written_question',
            revisionId: unpublishedRevisionId,
            at,
          }),
        ])

        expect(Option.getOrThrow(yield* workItemReader.find(id))).toMatchObject({
          resolvingRevisionId: Option.some(laterRevisionId),
        })
        expect(Option.getOrThrow(yield* workItemReader.find(other))).toMatchObject({
          resolvingRevisionId: Option.none(),
        })

        const reported = { type: 'oral_question', targetId: yield* WorkItemFixtures.uuid } as const

        yield* workItemRepository.save([
          WorkItemEvent.SourceAttached({
            itemId: other,
            source: {
              type: 'question_report',
              id: yield* WorkItemFixtures.uuid,
              question: Option.some(reported),
            },
            pathId: Option.none(),
          }),
        ])

        expect((yield* workItemReader.targets(other, { limit })).data).toEqual([reported, target])
      }),
    )

    it.effect('shows a detached source on its item only, without counting it', () =>
      Effect.gen(function* () {
        const workItemRepository = yield* WorkItemRepository
        const workItemReader = yield* WorkItemReader
        const { userId } = yield* WorkItemFixtures.handlerVisitor
        const pathId = yield* pathOf(examConfiguration)

        const [id, neighbour] = [
          yield* WorkItemFixtures.createItem('app_issue'),
          yield* WorkItemFixtures.createItem('app_issue'),
        ]

        const attach = Effect.fnUntraced(function* (itemId: typeof id) {
          const sourceId = yield* WorkItemFixtures.uuid

          yield* workItemRepository.save([
            WorkItemEvent.SourceAttached({
              itemId,
              source: { type: 'app_report', id: sourceId, question: Option.none() },
              pathId: Option.some(pathId),
            }),
          ])

          return sourceId
        })

        const [detached, kept, other] = [
          yield* attach(id),
          yield* attach(id),
          yield* attach(neighbour),
        ]

        yield* workItemRepository.save([
          WorkItemEvent.SourceDetached({ itemId: id, sourceId: detached }),
        ])

        const path: unknown = anyValue

        expect((yield* workItemReader.sources(id, { limit })).data).toEqual([
          { type: 'app_report', id: kept, path, attached: true },
          { type: 'app_report', id: detached, path, attached: false },
        ])
        expect((yield* workItemReader.sources(neighbour, { limit })).data).toEqual([
          { type: 'app_report', id: other, path, attached: true },
        ])
        expect(Option.getOrThrow(yield* workItemReader.find(id))).toMatchObject({
          submissionCount: 1,
        })

        const found = yield* workItemReader.list(userId, { sourceId: detached, limit })

        expect(found.data.map(item => item.id)).toEqual([id])

        yield* workItemRepository.save([
          WorkItemEvent.SourceDetached({ itemId: id, sourceId: kept }),
        ])

        expect(
          (yield* workItemReader.list(userId, { sourceId: kept, pathId, limit })).data,
        ).toEqual([])

        const check = yield* WorkItemFixtures.createItem('personal_data_check')

        yield* workItemRepository.addCheckedSources(check, [
          { type: 'app_report', id: kept, pathId: Option.some(pathId) },
        ])

        const listed = yield* workItemReader.list(userId, { sourceId: kept, pathId, limit })

        expect(listed.data.map(item => item.id)).toEqual([check])
      }),
    )

    it.effect('reads the assessments of the named sets', () =>
      Effect.gen(function* () {
        const workItemRepository = yield* WorkItemRepository
        const workItemReader = yield* WorkItemReader
        const { setId } = yield* WorkItemFixtures.submittedRecalledSet
        const position = RecalledQuestionPosition.make(1)
        const questionId = yield* WorkItemFixtures.uuid

        yield* workItemRepository.save([
          WorkItemEvent.RecallAssessed({
            recall: recalledMaterial,
            itemId: yield* WorkItemFixtures.createItem('task'),
            sourceId: setId,
            position,
            assessment: 'duplicate',
            questionId: Option.some(questionId),
          }),
        ])

        expect(yield* workItemReader.assessments([setId])).toEqual([
          {
            sourceId: setId,
            position,
            assessment: 'duplicate',
            questionId: Option.some(questionId),
          },
        ])
        expect(yield* workItemReader.assessments([yield* WorkItemFixtures.uuid])).toEqual([])
        expect(yield* workItemReader.assessments([])).toEqual([])
      }),
    )
  })
})
