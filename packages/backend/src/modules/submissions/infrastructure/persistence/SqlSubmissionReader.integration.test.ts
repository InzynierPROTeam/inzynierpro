import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import {
  RecalledQuestionNote,
  RecalledQuestionPosition,
} from '@inzpro/domain/modules/submissions/recalled-question-set'
import {
  appReportSubmission,
  questionReportSubmission,
  recalledQuestionSetSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import { DateTime, Effect, Option } from 'effect'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { RedactionRepository } from '../../application/ports/RedactionRepository.js'
import { SubmissionReader } from '../../application/ports/SubmissionReader.js'
import { SubmissionRepository } from '../../application/ports/SubmissionRepository.js'
import type { Submission, SubmissionReference } from '../../domain/Submission.js'
import * as SubmissionFixtures from '../../testing/SubmissionFixtures.js'

const typeOf = ({ type }: Submission) => type

const learnerWithThreeSubmissions = Effect.gen(function* () {
  const submissionRepository = yield* SubmissionRepository
  const { pathId, revisionId } = yield* SubmissionFixtures.reportedQuestion
  const learner = yield* SubmissionFixtures.newAccount

  const question = yield* submissionRepository.addQuestionReport(
    learner,
    pathId,
    SubmissionFixtures.questionReportOf(revisionId),
    SubmissionFixtures.received(1),
  )

  const set = yield* submissionRepository.addRecalledQuestionSet(
    learner,
    pathId,
    SubmissionFixtures.recalledSetOf(yield* SubmissionFixtures.uuid),
    SubmissionFixtures.received(2),
  )

  const app = yield* submissionRepository.addAppReport(
    learner,
    SubmissionFixtures.appReportOf(yield* SubmissionFixtures.uuid),
    SubmissionFixtures.received(3),
  )

  return {
    learner,
    question: Option.getOrThrow(question),
    set: Option.getOrThrow(set),
    app: Option.getOrThrow(app),
  }
})

integration('SqlSubmissionReader', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('pages through the submissions of one learner, newest first', () =>
      Effect.gen(function* () {
        const submissionReader = yield* SubmissionReader
        const { learner, question, set, app } = yield* learnerWithThreeSubmissions
        const limit = PageLimit.make(2)

        yield* learnerWithThreeSubmissions

        const first = yield* submissionReader.mySubmissions(learner, { limit })

        const second = yield* submissionReader.mySubmissions(learner, {
          limit,
          cursor: first.meta.nextCursor,
        })

        expect([first.meta.hasMore, second.meta.hasMore]).toEqual([true, false])
        expect([...first.data, ...second.data]).toMatchObject([
          { type: appReportSubmission, report: app },
          { type: recalledQuestionSetSubmission, set },
          { type: questionReportSubmission, report: question },
        ])
      }),
    )

    it.effect('finds the submissions of one learner that still hold typed text', () =>
      Effect.gen(function* () {
        const submissionReader = yield* SubmissionReader
        const redactionRepository = yield* RedactionRepository
        const { learner, question, set, app } = yield* learnerWithThreeSubmissions
        const neighbour = yield* learnerWithThreeSubmissions
        const itemId = yield* SubmissionFixtures.workItem

        const found = submissionReader
          .findWithFreeText(learner)
          .pipe(Effect.map(references => references.map(reference => reference.id).toSorted()))

        const redact = (
          submission: SubmissionReference,
          position: number,
          field: 'text' | 'comment',
        ) =>
          redactionRepository.redact({
            itemId,
            position,
            field,
            submission,
            actorId: learner,
            expiresAt: SubmissionFixtures.sentAt(30),
            replacement: '[redacted]',
          })

        expect(yield* found).toEqual([set.id, app.id].map(String).toSorted())
        expect(yield* found).not.toContain(question.id)

        const setReference = { type: recalledQuestionSetSubmission, id: set.id } as const

        yield* redact({ type: appReportSubmission, id: app.id }, 0, 'text')
        yield* redact(setReference, 1, 'text')

        expect(yield* found).toEqual([set.id])

        yield* redact(setReference, 2, 'text')

        expect(yield* found).toEqual([])
        expect(yield* submissionReader.findWithFreeText(neighbour.learner)).toHaveLength(2)

        const submissionRepository = yield* SubmissionRepository
        const author = yield* SubmissionFixtures.newAccount
        const noted = SubmissionFixtures.recalledSetOf(yield* SubmissionFixtures.uuid)

        const { id } = Option.getOrThrow(
          yield* submissionRepository.addRecalledQuestionSet(
            author,
            (yield* SubmissionFixtures.reportedQuestion).pathId,
            {
              ...noted,
              items: noted.items.map(item => ({
                ...item,
                note: Option.some(RecalledQuestionNote.make('Pytał pan Kowalski.')),
              })),
            },
            SubmissionFixtures.received(4),
          ),
        )

        const notedReference = { type: recalledQuestionSetSubmission, id } as const

        yield* redact(notedReference, 1, 'text')
        yield* redact(notedReference, 2, 'text')

        expect(yield* submissionReader.findWithFreeText(author)).toMatchObject([{ id }])
      }),
    )

    it.effect('finds the referenced submissions with their client context', () =>
      Effect.gen(function* () {
        const submissionReader = yield* SubmissionReader
        const { question, set, app } = yield* learnerWithThreeSubmissions

        const found = yield* submissionReader.findByReferences([
          { type: appReportSubmission, id: app.id },
          { type: questionReportSubmission, id: question.id },
        ])

        expect(found.map(typeOf).toSorted()).toEqual([
          appReportSubmission,
          questionReportSubmission,
        ])
        expect(found).toContainEqual({
          type: questionReportSubmission,
          report: question,
          clientVersion: Option.some('test'),
          locationId: Option.none(),
        })
        expect(
          yield* submissionReader.findRecalledQuestion(set.id, RecalledQuestionPosition.make(2)),
        ).toBe(true)
        expect(
          yield* submissionReader.findRecalledQuestion(set.id, RecalledQuestionPosition.make(3)),
        ).toBe(false)
      }),
    )

    it.effect('lists the unexpired redactions of one item with their originals', () =>
      Effect.gen(function* () {
        const submissionReader = yield* SubmissionReader
        const redactionRepository = yield* RedactionRepository
        const { learner, app, set } = yield* learnerWithThreeSubmissions

        const [itemId, otherItemId] = [
          yield* SubmissionFixtures.workItem,
          yield* SubmissionFixtures.workItem,
        ]

        const redact = (
          item: typeof itemId,
          position: number,
          expiresAt: DateTime.Utc,
          submission:
            | { readonly type: typeof appReportSubmission; readonly id: typeof app.id }
            | { readonly type: typeof recalledQuestionSetSubmission; readonly id: typeof set.id },
        ) =>
          redactionRepository
            .redact({
              itemId: item,
              position,
              field: 'text',
              submission,
              actorId: learner,
              expiresAt,
              replacement: '[redacted]',
            })
            .pipe(Effect.map(Option.getOrThrow))

        const setReference = { type: recalledQuestionSetSubmission, id: set.id } as const
        const id = yield* redact(itemId, 1, SubmissionFixtures.sentAt(30), setReference)

        yield* redact(itemId, 2, SubmissionFixtures.sentAt(5), setReference)
        yield* redact(otherItemId, 0, SubmissionFixtures.sentAt(30), {
          type: appReportSubmission,
          id: app.id,
        })

        const page = yield* submissionReader.redactions(itemId, SubmissionFixtures.sentAt(10), {
          limit: PageLimit.make(10),
        })

        expect(page.data).toEqual([
          {
            id,
            sourceId: set.id,
            position: 1,
            field: 'text',
            expiresAt: SubmissionFixtures.sentAt(30),
          },
        ])
        expect(page.meta.total).toBe(1)
        expect(yield* submissionReader.original(itemId, id, SubmissionFixtures.sentAt(10))).toEqual(
          Option.some('Omów odbiór robót.'),
        )
        expect(yield* submissionReader.original(itemId, id, SubmissionFixtures.sentAt(30))).toEqual(
          Option.none(),
        )
        expect(
          yield* submissionReader.original(otherItemId, id, SubmissionFixtures.sentAt(10)),
        ).toEqual(Option.none())
      }),
    )
  })
})
