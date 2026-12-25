import { expect } from '@effect/vitest'
import {
  appReportSubmission,
  EditorReply,
  questionReportSubmission,
  recalledQuestionSetSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'

import { SubmissionReader } from '../../application/ports/SubmissionReader.js'
import { SubmissionRepository } from '../../application/ports/SubmissionRepository.js'
import * as SubmissionFixtures from '../../testing/SubmissionFixtures.js'

integration('SqlSubmissionRepository', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('takes one open report of a kind for each learner and revision', () =>
      Effect.gen(function* () {
        const submissionRepository = yield* SubmissionRepository
        const { pathId, revisionId } = yield* SubmissionFixtures.reportedQuestion

        const [learner, other] = [
          yield* SubmissionFixtures.newAccount,
          yield* SubmissionFixtures.newAccount,
        ]

        const report = SubmissionFixtures.questionReportOf(revisionId)

        const add = (userId: typeof learner, sent = report) =>
          submissionRepository.addQuestionReport(
            userId,
            pathId,
            sent,
            SubmissionFixtures.received(1),
          )

        const first = Option.getOrThrow(yield* add(learner))

        expect(first).toMatchObject({
          qualificationPathId: pathId,
          target: report.target,
          kind: 'wrong_answer',
          status: 'received',
          editorReply: Option.none(),
        })
        expect(yield* add(learner)).toEqual(Option.none())
        expect(Option.isSome(yield* add(other))).toBe(true)
        expect(
          Option.isSome(
            yield* add(
              learner,
              SubmissionFixtures.questionReportOf(revisionId, 'explanation_error'),
            ),
          ),
        ).toBe(true)

        const reference = { type: questionReportSubmission, id: first.id } as const

        yield* submissionRepository.changeStatus(
          reference,
          'resolved',
          Option.some(EditorReply.make('Poprawione.')),
        )

        expect(Option.isSome(yield* add(learner))).toBe(true)
        expect(
          yield* submissionRepository.changeStatus(reference, 'in_review', Option.none()),
        ).toBe(false)
        expect(yield* submissionRepository.lock(reference)).toEqual(
          Option.some({ authorId: Option.some(learner), status: 'resolved' }),
        )
      }),
    )

    it.effect('stores a sent report or set once for each learner', () =>
      Effect.gen(function* () {
        const submissionRepository = yield* SubmissionRepository
        const { pathId } = yield* SubmissionFixtures.reportedQuestion

        const [learner, other] = [
          yield* SubmissionFixtures.newAccount,
          yield* SubmissionFixtures.newAccount,
        ]

        const submissionId = yield* SubmissionFixtures.uuid
        const app = SubmissionFixtures.appReportOf(submissionId)
        const set = SubmissionFixtures.recalledSetOf(submissionId)

        const storedApp = yield* submissionRepository.addAppReport(
          learner,
          app,
          SubmissionFixtures.received(1),
        )

        const storedSet = yield* submissionRepository.addRecalledQuestionSet(
          learner,
          pathId,
          set,
          SubmissionFixtures.received(1),
        )

        expect(Option.getOrThrow(storedApp)).toMatchObject({ text: app.text, category: 'bug' })
        expect(Option.getOrThrow(storedSet)).toMatchObject({
          qualificationPathId: pathId,
          context: set.context,
          items: set.items,
        })
        expect(
          yield* submissionRepository.addAppReport(learner, app, SubmissionFixtures.received(2)),
        ).toEqual(Option.none())
        expect(
          yield* submissionRepository.addRecalledQuestionSet(
            learner,
            pathId,
            set,
            SubmissionFixtures.received(2),
          ),
        ).toEqual(Option.none())
        expect(yield* submissionRepository.findAppReport(learner, submissionId)).toEqual(storedApp)
        expect(yield* submissionRepository.findRecalledQuestionSet(learner, submissionId)).toEqual(
          storedSet,
        )
        expect(yield* submissionRepository.findAppReport(other, submissionId)).toEqual(
          Option.none(),
        )
        expect(
          Option.isSome(
            yield* submissionRepository.addAppReport(other, app, SubmissionFixtures.received(3)),
          ),
        ).toBe(true)
      }),
    )

    it.effect('makes a second change wait for the row of the submission', () =>
      Effect.gen(function* () {
        const submissionRepository = yield* SubmissionRepository
        const transaction = yield* Transaction

        const report = Option.getOrThrow(
          yield* submissionRepository.addAppReport(
            yield* SubmissionFixtures.newAccount,
            SubmissionFixtures.appReportOf(yield* SubmissionFixtures.uuid),
            SubmissionFixtures.received(1),
          ),
        )

        const lock = submissionRepository.lock({ type: appReportSubmission, id: report.id })

        const [first, second] = yield* overlap(lock, transaction.run(lock))

        expect(second).toEqual(first)
      }),
    )

    it.effect('changes the status of the submission and forgets only its author', () =>
      Effect.gen(function* () {
        const submissionRepository = yield* SubmissionRepository
        const submissionReader = yield* SubmissionReader
        const { pathId, revisionId } = yield* SubmissionFixtures.reportedQuestion

        const [learner, other] = [
          yield* SubmissionFixtures.newAccount,
          yield* SubmissionFixtures.newAccount,
        ]

        const submit = Effect.fnUntraced(function* (userId: typeof learner) {
          const question = yield* submissionRepository.addQuestionReport(
            userId,
            pathId,
            {
              ...SubmissionFixtures.questionReportOf(revisionId),
              locationId: Option.some(yield* SubmissionFixtures.uuid),
            },
            SubmissionFixtures.received(1),
          )

          const app = yield* submissionRepository.addAppReport(
            userId,
            SubmissionFixtures.appReportOf(yield* SubmissionFixtures.uuid),
            SubmissionFixtures.received(1),
          )

          const set = yield* submissionRepository.addRecalledQuestionSet(
            userId,
            pathId,
            SubmissionFixtures.recalledSetOf(yield* SubmissionFixtures.uuid),
            SubmissionFixtures.received(1),
          )

          return [
            { type: questionReportSubmission, id: Option.getOrThrow(question).id },
            { type: appReportSubmission, id: Option.getOrThrow(app).id },
            { type: recalledQuestionSetSubmission, id: Option.getOrThrow(set).id },
          ] as const
        })

        const mine = yield* submit(learner)
        const theirs = yield* submit(other)

        const locks = (references: typeof mine) =>
          Effect.forEach(references, reference => submissionRepository.lock(reference))

        for (const reference of mine) {
          expect(
            yield* submissionRepository.changeStatus(reference, 'in_review', Option.none()),
          ).toBe(true)
        }

        yield* submissionRepository.anonymizeAuthor(learner)

        const records = yield* submissionReader.findByReferences([mine[0], theirs[0]])
        const placed = records.filter(record => Option.isSome(record.locationId))

        expect(placed.map(record => record.type === 'question_report' && record.report.id)).toEqual(
          [theirs[0].id],
        )

        expect(yield* locks(mine)).toEqual(
          mine.map(() => Option.some({ authorId: Option.none(), status: 'in_review' })),
        )
        expect(yield* locks(theirs)).toEqual(
          theirs.map(() => Option.some({ authorId: Option.some(other), status: 'received' })),
        )
      }),
    )
  })
})
