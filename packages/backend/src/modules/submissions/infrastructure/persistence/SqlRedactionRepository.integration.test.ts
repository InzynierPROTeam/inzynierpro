import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import {
  appReportSubmission,
  recalledQuestionSetSubmission,
  redactedSubmissionText,
} from '@inzpro/domain/modules/submissions/submission'
import { redactionFieldNote, type WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'

import { RedactionRepository } from '../../application/ports/RedactionRepository.js'
import { SubmissionReader } from '../../application/ports/SubmissionReader.js'
import { SubmissionRepository } from '../../application/ports/SubmissionRepository.js'
import type { SubmissionReference } from '../../domain/Submission.js'
import * as SubmissionFixtures from '../../testing/SubmissionFixtures.js'

const scenario = Effect.gen(function* () {
  const submissionRepository = yield* SubmissionRepository
  const redactionRepository = yield* RedactionRepository
  const submissionReader = yield* SubmissionReader
  const { pathId } = yield* SubmissionFixtures.reportedQuestion
  const learner = yield* SubmissionFixtures.newAccount
  const appSubmissionId = yield* SubmissionFixtures.uuid
  const setSubmissionId = yield* SubmissionFixtures.uuid

  const app = Option.getOrThrow(
    yield* submissionRepository.addAppReport(
      learner,
      SubmissionFixtures.appReportOf(appSubmissionId),
      SubmissionFixtures.received(1),
    ),
  )

  const set = Option.getOrThrow(
    yield* submissionRepository.addRecalledQuestionSet(
      learner,
      pathId,
      SubmissionFixtures.recalledSetOf(setSubmissionId),
      SubmissionFixtures.received(2),
    ),
  )

  const appReference = { type: appReportSubmission, id: app.id } as const
  const setReference = { type: recalledQuestionSetSubmission, id: set.id } as const

  return {
    learner,
    appReference,
    setReference,
    anotherApp: Effect.gen(function* () {
      const report = yield* submissionRepository.addAppReport(
        learner,
        SubmissionFixtures.appReportOf(yield* SubmissionFixtures.uuid),
        SubmissionFixtures.received(3),
      )

      return { type: appReportSubmission, id: Option.getOrThrow(report).id } as const
    }),
    redact: (
      itemId: WorkItemId,
      submission: SubmissionReference,
      {
        position = 0,
        field = 'text',
        expiresAt = SubmissionFixtures.sentAt(30),
      }: {
        readonly position?: number
        readonly field?: 'text' | typeof redactionFieldNote
        readonly expiresAt?: ReturnType<typeof SubmissionFixtures.sentAt>
      } = {},
    ) =>
      redactionRepository.redact({
        itemId,
        submission,
        position,
        field,
        expiresAt,
        actorId: learner,
        replacement: redactedSubmissionText,
      }),
    appText: submissionRepository
      .findAppReport(learner, appSubmissionId)
      .pipe(Effect.map(report => Option.getOrThrow(report).text)),
    setItems: submissionRepository
      .findRecalledQuestionSet(learner, setSubmissionId)
      .pipe(Effect.map(found => Option.getOrThrow(found).items)),
    redactionsOf: (itemId: WorkItemId) =>
      submissionReader
        .redactions(itemId, SubmissionFixtures.sentAt(0), { limit: PageLimit.make(10) })
        .pipe(Effect.map(page => page.data.map(redaction => redaction.id).toSorted())),
  }
})

integration('SqlRedactionRepository', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('replaces one text once and keeps the original for its item', () =>
      Effect.gen(function* () {
        const redactionRepository = yield* RedactionRepository
        const { setReference, redact, setItems, appText, redactionsOf } = yield* scenario

        const [itemId, otherItemId] = [
          yield* SubmissionFixtures.workItem,
          yield* SubmissionFixtures.workItem,
        ]

        const before = yield* setItems
        const untouched = yield* appText

        const id = Option.getOrThrow(yield* redact(itemId, setReference, { position: 1 }))

        expect(yield* setItems).toEqual([{ ...before[0], text: redactedSubmissionText }, before[1]])
        expect(yield* appText).toBe(untouched)
        expect(yield* redact(itemId, setReference, { position: 1 })).toEqual(Option.none())
        expect(yield* redact(itemId, setReference, { position: 3 })).toEqual(Option.none())
        expect(
          yield* redact(itemId, setReference, { position: 1, field: redactionFieldNote }),
        ).toEqual(Option.none())
        expect(
          yield* redactionRepository.restore(otherItemId, id, SubmissionFixtures.sentAt(10)),
        ).toEqual(Option.none())
        expect(
          yield* redactionRepository.restore(itemId, id, SubmissionFixtures.sentAt(30)),
        ).toEqual(Option.none())
        expect(yield* redactionsOf(itemId)).toEqual([id])

        expect(
          yield* redactionRepository.restore(itemId, id, SubmissionFixtures.sentAt(10)),
        ).toEqual(Option.some({ field: 'text', position: 1, sourceId: setReference.id }))
        expect(yield* setItems).toEqual(before)
        expect(yield* redactionsOf(itemId)).toEqual([])
      }),
    )

    it.effect('never keeps the marker as the original when a text is redacted twice at once', () =>
      Effect.gen(function* () {
        const transaction = yield* Transaction
        const { appReference, redact } = yield* scenario

        const [itemId, otherItemId] = [
          yield* SubmissionFixtures.workItem,
          yield* SubmissionFixtures.workItem,
        ]

        const [first, second] = yield* overlap(
          redact(itemId, appReference),
          transaction.run(redact(otherItemId, appReference)),
        )

        expect([Option.isSome(first), Option.isSome(second)]).toEqual([true, false])
      }),
    )

    it.effect('moves originals between items, of one submission or all of them', () =>
      Effect.gen(function* () {
        const redactionRepository = yield* RedactionRepository
        const { appReference, setReference, redact, redactionsOf, anotherApp } = yield* scenario

        const [from, to, bystander] = [
          yield* SubmissionFixtures.workItem,
          yield* SubmissionFixtures.workItem,
          yield* SubmissionFixtures.workItem,
        ]

        const ofApp = Option.getOrThrow(yield* redact(from, appReference))
        const ofSet = Option.getOrThrow(yield* redact(from, setReference, { position: 1 }))
        const other = Option.getOrThrow(yield* redact(bystander, setReference, { position: 2 }))

        const ofOtherApp = Option.getOrThrow(yield* redact(from, yield* anotherApp))

        yield* redactionRepository.move(from, to, appReference)

        expect(yield* redactionsOf(from)).toEqual([ofSet, ofOtherApp].toSorted())
        expect(yield* redactionsOf(to)).toEqual([ofApp])

        yield* redactionRepository.moveAll(from, to)

        expect(yield* redactionsOf(from)).toEqual([])
        expect(yield* redactionsOf(to)).toEqual([ofApp, ofSet, ofOtherApp].toSorted())
        expect(yield* redactionsOf(bystander)).toEqual([other])
      }),
    )

    it.effect('purges every original of one author and leaves those of others', () =>
      Effect.gen(function* () {
        const redactionRepository = yield* RedactionRepository
        const author = yield* scenario
        const neighbour = yield* scenario
        const itemId = yield* SubmissionFixtures.workItem

        yield* author.redact(itemId, author.appReference)
        yield* author.redact(itemId, author.setReference, { position: 1 })

        const kept = Option.getOrThrow(yield* neighbour.redact(itemId, neighbour.appReference))

        yield* redactionRepository.purgeByAuthor(author.learner)

        expect(yield* author.redactionsOf(itemId)).toEqual([kept])
      }),
    )

    it.effect('purges only the originals that have expired', () =>
      Effect.gen(function* () {
        const redactionRepository = yield* RedactionRepository
        const { appReference, setReference, redact, appText, redactionsOf } = yield* scenario
        const itemId = yield* SubmissionFixtures.workItem

        yield* redact(itemId, appReference, { expiresAt: SubmissionFixtures.sentAt(10) })

        const kept = Option.getOrThrow(
          yield* redact(itemId, setReference, {
            position: 1,
            expiresAt: SubmissionFixtures.sentAt(11),
          }),
        )

        yield* redactionRepository.purgeExpired(SubmissionFixtures.sentAt(10))

        expect(yield* redactionsOf(itemId)).toEqual([kept])
        expect(yield* appText).toBe(redactedSubmissionText)
      }),
    )
  })
})
