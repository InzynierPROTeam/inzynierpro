import { expect } from '@effect/vitest'
import type { Uuid } from '@inzpro/domain/common/id'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { AppReportPageUrl } from '@inzpro/domain/modules/submissions/app-report'
import {
  appReportSubmission,
  EditorReply,
  questionReportSubmission,
  recalledQuestionSetSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'

import { SubmissionReader } from '../../application/ports/SubmissionReader.js'
import { SubmissionRepository } from '../../application/ports/SubmissionRepository.js'
import type { SubmissionReference } from '../../domain/Submission.js'
import * as SubmissionFixtures from '../../testing/SubmissionFixtures.js'

const expectLocksInIdOrder = Effect.fnUntraced(function* <E, R>(
  add: (userId: UserId, submissionId: Uuid) => Effect.Effect<SubmissionReference, E, R>,
) {
  const submissionRepository = yield* SubmissionRepository
  const transaction = yield* Transaction
  const learner = yield* SubmissionFixtures.newAccount
  const [earlier, later] = [yield* SubmissionFixtures.uuid, yield* SubmissionFixtures.uuid]
  const added = [yield* add(learner, later), yield* add(learner, earlier)]
  const [lowest, highest] = added.toSorted((left, right) => left.id.localeCompare(right.id))

  yield* submissionRepository.changeStatus(lowest!, 'in_review', Option.none())

  yield* overlap(
    submissionRepository.lock(lowest!),
    transaction.run(submissionRepository.lockByAuthor(learner)),
    {
      whileWaiting: transaction
        .run(submissionRepository.lock(highest!))
        .pipe(Effect.timeout('5 seconds')),
    },
  )

  expect(yield* submissionRepository.lock(highest!)).toEqual(
    Option.some({ authorId: Option.some(learner), status: 'received' }),
  )
})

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

    it.effect('takes the app reports of an author in id order', () =>
      expectLocksInIdOrder((userId, submissionId) =>
        SubmissionRepository.use(submissionRepository =>
          submissionRepository.addAppReport(
            userId,
            SubmissionFixtures.appReportOf(submissionId),
            SubmissionFixtures.received(1),
          ),
        ).pipe(
          Effect.map(added => ({ type: appReportSubmission, id: Option.getOrThrow(added).id })),
        ),
      ),
    )

    it.effect('takes the app reports that name an author together with their own, by id', () =>
      Effect.gen(function* () {
        const submissionRepository = yield* SubmissionRepository
        const transaction = yield* Transaction
        const learner = yield* SubmissionFixtures.newAccount
        const other = yield* SubmissionFixtures.newAccount

        const submit = Effect.fnUntraced(function* (userId: UserId, pageUrl: string) {
          const added = yield* submissionRepository.addAppReport(
            userId,
            {
              ...SubmissionFixtures.appReportOf(yield* SubmissionFixtures.uuid),
              pageUrl: AppReportPageUrl.make(pageUrl),
            },
            SubmissionFixtures.received(1),
          )

          return {
            type: appReportSubmission,
            id: Option.getOrThrow(added).id,
          } satisfies SubmissionReference
        })

        const naming = yield* submit(other, `https://app.inzynierpro.pl/uzytkownik/${learner}`)
        const own = yield* submit(learner, 'https://app.inzynierpro.pl/nauka')

        yield* submissionRepository.changeStatus(naming, 'in_review', Option.none())

        yield* overlap(
          submissionRepository.lock(naming),
          transaction.run(submissionRepository.lockByAuthor(learner)),
          {
            whileWaiting: transaction
              .run(submissionRepository.lock(own))
              .pipe(Effect.timeout('5 seconds')),
          },
        )

        expect(yield* submissionRepository.lock(own)).toEqual(
          Option.some({ authorId: Option.some(learner), status: 'received' }),
        )
      }),
    )

    it.effect('takes the recalled sets of an author in id order', () =>
      Effect.gen(function* () {
        const { pathId } = yield* SubmissionFixtures.reportedQuestion

        yield* expectLocksInIdOrder((userId, submissionId) =>
          SubmissionRepository.use(submissionRepository =>
            submissionRepository.addRecalledQuestionSet(
              userId,
              pathId,
              SubmissionFixtures.recalledSetOf(submissionId),
              SubmissionFixtures.received(1),
            ),
          ).pipe(
            Effect.map(added => ({
              type: recalledQuestionSetSubmission,
              id: Option.getOrThrow(added).id,
            })),
          ),
        )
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

    it.effect('normalizes the page address of an anonymized app report', () =>
      Effect.gen(function* () {
        const submissionRepository = yield* SubmissionRepository
        const learner = yield* SubmissionFixtures.newAccount
        const other = yield* SubmissionFixtures.newAccount

        const submit = Effect.fnUntraced(function* (userId: typeof learner, pageUrl: string) {
          const submissionId = yield* SubmissionFixtures.uuid

          yield* submissionRepository.addAppReport(
            userId,
            {
              ...SubmissionFixtures.appReportOf(submissionId),
              pageUrl: AppReportPageUrl.make(pageUrl),
            },
            SubmissionFixtures.received(1),
          )

          return submissionId
        })

        const withQuery = yield* submit(learner, 'https://app.inzynierpro.pl/zrodla?q=test#part')
        const withFragment = yield* submit(learner, 'https://app.inzynierpro.pl/pytania#part?q=1')
        const plain = yield* submit(learner, 'https://app.inzynierpro.pl/nauka')
        const theirs = yield* submit(other, 'https://app.inzynierpro.pl/zrodla?q=test#part')

        const pageUrls = Effect.forEach(
          [
            [learner, withQuery],
            [learner, withFragment],
            [learner, plain],
            [other, theirs],
          ] as const,
          ([userId, submissionId]) =>
            submissionRepository
              .findAppReport(userId, submissionId)
              .pipe(Effect.map(found => Option.getOrThrow(found))),
        )

        const reports = yield* pageUrls

        yield* submissionRepository.anonymizeAuthor(learner)

        const submissionReader = yield* SubmissionReader

        const records = yield* submissionReader.findByReferences(
          reports.map(report => ({ type: appReportSubmission, id: report.id })),
        )

        expect(
          Object.fromEntries(
            records.flatMap(record =>
              record.type === appReportSubmission
                ? [[record.report.id, record.report.pageUrl]]
                : [],
            ),
          ),
        ).toEqual({
          [reports[0]!.id]: 'https://app.inzynierpro.pl/zrodla',
          [reports[1]!.id]: 'https://app.inzynierpro.pl/pytania',
          [reports[2]!.id]: 'https://app.inzynierpro.pl/nauka',
          [reports[3]!.id]: 'https://app.inzynierpro.pl/zrodla?q=test#part',
        })
      }),
    )

    it.effect('removes a deleted account’s id from the page path of every app report', () =>
      Effect.gen(function* () {
        const submissionRepository = yield* SubmissionRepository
        const submissionReader = yield* SubmissionReader
        const learner = yield* SubmissionFixtures.newAccount
        const other = yield* SubmissionFixtures.newAccount
        const departed = yield* SubmissionFixtures.newAccount
        const app = 'https://app.inzynierpro.pl'
        const profiles = `${app}/uzytkownik`

        const percentEncoded = (value: string) =>
          Array.from(value, character => `%${character.charCodeAt(0).toString(16)}`).join('')

        const submit = Effect.fnUntraced(function* (userId: UserId, pageUrl: string) {
          const added = yield* submissionRepository.addAppReport(
            userId,
            {
              ...SubmissionFixtures.appReportOf(yield* SubmissionFixtures.uuid),
              pageUrl: AppReportPageUrl.make(pageUrl),
            },
            SubmissionFixtures.received(1),
          )

          return {
            type: appReportSubmission,
            id: Option.getOrThrow(added).id,
          } satisfies SubmissionReference
        })

        const own = [
          [`${profiles}/${learner}`, `${profiles}/`],
          [
            `${profiles}/${learner.toUpperCase()}/x/${learner}?from=${learner}#${learner}`,
            `${profiles}//x/`,
          ],
          [`${profiles}/${percentEncoded(learner)}`, `${profiles}/`],
          [
            `${profiles}/${percentEncoded(learner.toUpperCase()).toUpperCase()}/x`,
            `${profiles}//x`,
          ],
          [
            `${profiles}/${learner.replaceAll('-', '%2D')}${percentEncoded(learner).slice(0, 3)}`,
            `${profiles}/${percentEncoded(learner).slice(0, 3)}`,
          ],
          [`${profiles}/${other}`, `${profiles}/${other}`],
        ] as const

        const cases = [
          ...own.map(([sent, kept]) => [learner, sent, kept, Option.none<UserId>()] as const),
          [
            other,
            `${profiles}/${learner}?tab=${learner}#part`,
            `${profiles}/?tab=${learner}#part`,
            Option.some(other),
          ],
          [
            other,
            `${app}/zrodla?from=${learner}#${learner}`,
            `${app}/zrodla?from=${learner}#${learner}`,
            Option.some(other),
          ],
          [departed, `${profiles}/${learner}?tab=1`, `${profiles}/`, Option.none<UserId>()],
        ] as const

        const references = yield* Effect.forEach(cases, ([userId, sent]) => submit(userId, sent))

        yield* submissionRepository.anonymizeAuthor(departed)
        yield* submissionRepository.anonymizeAuthor(learner)
        yield* submissionRepository.anonymizeAuthor(learner)

        const records = yield* submissionReader.findByReferences(references)

        const pageUrls = Object.fromEntries(
          records.flatMap(record =>
            record.type === appReportSubmission ? [[record.report.id, record.report.pageUrl]] : [],
          ),
        )

        const locks = yield* Effect.forEach(references, reference =>
          submissionRepository.lock(reference),
        )

        expect(references.map(({ id }) => pageUrls[id])).toEqual(cases.map(([, , kept]) => kept))
        expect(locks).toEqual(
          cases.map(([, , , authorId]) => Option.some({ authorId, status: 'received' })),
        )
      }),
    )
  })
})
