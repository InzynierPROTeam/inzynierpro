import { expect } from '@effect/vitest'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { examConfiguration, examRuntime, pathOf } from '~backend/testing/ExamContent.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'

import { WorkItemEvent } from '../domain/WorkItemEvent.js'
import * as WorkItemFixtures from '../testing/WorkItemFixtures.js'
import { WorkItemRepository } from './ports/WorkItemRepository.js'
import { WorkIntake } from './work-items/WorkIntake.js'
import { WorkItems } from './WorkItems.js'

type Uuid = Effect.Success<typeof WorkItemFixtures.uuid>

const issueAbout = Effect.fnUntraced(function* (...questionIds: ReadonlyArray<Uuid>) {
  const workItemRepository = yield* WorkItemRepository

  const id = yield* WorkItemFixtures.createItem('question_issue', {
    questionId: Option.some(yield* WorkItemFixtures.uuid),
  })

  for (const questionId of questionIds) {
    yield* workItemRepository.save([
      WorkItemEvent.TargetAdded({
        itemId: id,
        target: { type: 'written_question', targetId: questionId },
      }),
    ])
  }

  return id
})

const rowOf = Effect.fnUntraced(function* (id: Effect.Success<ReturnType<typeof issueAbout>>) {
  const workItemRepository = yield* WorkItemRepository
  const transaction = yield* Transaction

  return yield* transaction.run(workItemRepository.lock(id)).pipe(Effect.timeout('5 seconds'))
})

integration('WorkItems locking', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('waits for the question of an item before taking its row', () =>
      Effect.gen(function* () {
        const workItemRepository = yield* WorkItemRepository
        const workItems = yield* WorkItems
        const transaction = yield* Transaction
        const questionId = yield* WorkItemFixtures.uuid
        const id = yield* issueAbout(questionId)

        const [, locked] = yield* overlap(
          workItemRepository.lockTarget(questionId),
          transaction.run(workItems.lock(id)),
          { whileWaiting: rowOf(id) },
        )

        expect(locked.id).toBe(id)
      }),
    )

    it.effect('publishes a fix in the order a report locks in', () =>
      Effect.gen(function* () {
        const workItemRepository = yield* WorkItemRepository
        const workItems = yield* WorkItems
        const transaction = yield* Transaction
        const { userId } = yield* WorkItemFixtures.handlerVisitor
        const questionId = yield* WorkItemFixtures.uuid
        const revisionId = yield* WorkItemFixtures.uuid
        const id = yield* issueAbout(questionId)

        yield* workItemRepository.save([
          WorkItemEvent.FixLinked({
            itemId: id,
            type: 'written_question',
            revisionId,
            at: yield* DateTime.now,
          }),
        ])

        const [, published] = yield* overlap(
          workItemRepository.lockTarget(questionId),
          transaction.run(workItems.publishFix(userId, { questionId, revisionId })),
          { whileWaiting: rowOf(id) },
        )

        expect(published).toEqual(Option.some(id))
      }),
    )

    it.effect('takes the targets of every item of the question before any of their rows', () =>
      Effect.gen(function* () {
        const workItemRepository = yield* WorkItemRepository
        const workItems = yield* WorkItems
        const transaction = yield* Transaction
        const { userId } = yield* WorkItemFixtures.handlerVisitor
        const questionId = yield* WorkItemFixtures.uuid
        const otherQuestionId = yield* WorkItemFixtures.uuid
        const revisionId = yield* WorkItemFixtures.uuid
        const opened = yield* issueAbout(questionId)
        const shared = yield* issueAbout(questionId, otherQuestionId)

        yield* workItemRepository.save([
          WorkItemEvent.FixLinked({
            itemId: opened,
            type: 'written_question',
            revisionId,
            at: yield* DateTime.now,
          }),
        ])

        const [, published] = yield* overlap(
          workItemRepository.lockTarget(otherQuestionId),
          transaction.run(workItems.publishFix(userId, { questionId, revisionId })),
          { whileWaiting: rowOf(opened).pipe(Effect.andThen(rowOf(shared))) },
        )

        expect(published).toEqual(Option.some(opened))
        expect(Option.getOrThrow(yield* rowOf(shared)).hasPublishedFix).toBe(true)
      }),
    )

    it.effect('attaches a report without waiting for another question of the issue', () =>
      Effect.gen(function* () {
        const workItemRepository = yield* WorkItemRepository
        const workIntake = yield* WorkIntake
        const transaction = yield* Transaction
        const { userId } = yield* WorkItemFixtures.handlerVisitor
        const pathId = yield* pathOf(examConfiguration)
        const reported = yield* WorkItemFixtures.uuid
        const other = yield* WorkItemFixtures.uuid
        const id = yield* issueAbout(reported, other)
        const reportId = yield* WorkItemFixtures.uuid

        const attach = workIntake.attachQuestionReport({
          authorId: userId,
          reportId,
          reportKind: 'wrong_answer',
          questionType: 'written_question',
          questionId: reported,
          pathId,
        })

        yield* overlap(
          workItemRepository.lockTarget(other),
          transaction.run(workItemRepository.lockTarget(other)),
          { whileWaiting: transaction.run(attach).pipe(Effect.timeout('5 seconds')) },
        )

        expect(Option.getOrThrow(yield* rowOf(id)).sources.map(source => source.id)).toEqual([
          reportId,
        ])
      }),
    )
  })
})
