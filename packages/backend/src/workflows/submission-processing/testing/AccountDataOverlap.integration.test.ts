import { expect } from '@effect/vitest'
import { Uuid } from '@inzpro/domain/common/id'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { adminRole } from '@inzpro/domain/common/role'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import {
  AppReportId,
  AppReportPageUrl,
  AppReportText,
} from '@inzpro/domain/modules/submissions/app-report'
import { QuestionReportId } from '@inzpro/domain/modules/submissions/question-report'
import {
  appReportSubmission,
  ClientVersion,
  questionReportSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import { workStatusInProgress } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { SubmissionRedactions } from '~backend/modules/submissions/public.js'
import {
  lockSubmission,
  lockSubmissionsOf,
  purgeOriginalsOf,
} from '~backend/modules/submissions/testing/SubmissionCleanupSteps.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import {
  addExamDocument,
  addExamQuestion,
  examConfiguration,
  examRuntime,
} from '~backend/testing/ExamContent.js'
import { overlap, overlapInTurn } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'
import { staffVisitor } from '~backend/testing/StaffVisitors.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import * as ChangeWorkStatusCommand from '../application/ChangeWorkStatusCommand.js'
import * as MergeWorkCommand from '../application/MergeWorkCommand.js'
import * as MoveSourceCommand from '../application/MoveSourceCommand.js'
import * as RestoreFieldCommand from '../application/RestoreFieldCommand.js'

const scenario = Effect.gen(function* () {
  const editor = yield* staffVisitor({ role: adminRole, permissions: [] })
  const submissionRedactions = yield* SubmissionRedactions
  const secureRandom = yield* SecureRandom.SecureRandom

  const reported = Effect.gen(function* () {
    const author = yield* signedInVisitor

    const report = yield* author.client.SubmissionIntake.SubmitAppReport({
      payload: {
        submissionId: Uuid.make(yield* secureRandom.uuidV7()),
        category: 'bug',
        text: AppReportText.make('Test-only report'),
        pageUrl: AppReportPageUrl.make('https://app.inzynierpro.pl/'),
        clientVersion: ClientVersion.make('web-test'),
      },
    })

    const items = yield* editor.client.WorkItems.ListWorkItems({
      query: { sourceId: Uuid.make(report.id), limit: PageLimit.make(1) },
    })

    return { authorId: author.userId, reportId: AppReportId.make(report.id), item: items.data[0]! }
  })

  const source = yield* reported
  const target = yield* reported

  const redactionId = Option.getOrThrow(
    yield* submissionRedactions.redact(
      editor.userId,
      source.item.id,
      { type: appReportSubmission, id: source.reportId },
      { position: 0, field: 'text' },
    ),
  )

  const itemsOfSource = editor.client.WorkItems.ListWorkItems({
    query: { sourceId: Uuid.make(source.reportId), limit: PageLimit.make(10) },
  }).pipe(Effect.map(page => page.data.map(item => item.id)))

  return {
    authorId: source.authorId,
    itemsOfSource,
    redactionId,
    ids: {
      actorId: editor.userId,
      itemId: source.item.id,
      targetId: target.item.id,
      sourceId: Uuid.make(source.reportId),
    },
  }
})

const taskOfOneAuthor = Effect.gen(function* () {
  const editor = yield* staffVisitor({ role: adminRole, permissions: [] })
  const author = yield* signedInVisitor
  const secureRandom = yield* SecureRandom.SecureRandom

  const { qualificationPathId } = yield* author.client.Preparation.CompleteOnboarding({
    payload: examConfiguration,
  })

  const documentId = yield* addExamDocument(qualificationPathId)
  const question = yield* addExamQuestion(qualificationPathId, documentId)

  const appReport = yield* author.client.SubmissionIntake.SubmitAppReport({
    payload: {
      submissionId: Uuid.make(yield* secureRandom.uuidV7()),
      category: 'bug',
      text: AppReportText.make('Test-only report'),
      pageUrl: AppReportPageUrl.make('https://app.inzynierpro.pl/'),
      clientVersion: ClientVersion.make('web-test'),
    },
  })

  const questionReport = yield* author.client.SubmissionIntake.ReportQuestion({
    params: { qualificationPathId },
    payload: {
      target: {
        kind: 'written_question',
        revisionId: QuestionRevisionId.make(question.revisionId),
      },
      kind: 'wrong_answer',
      comment: null,
      location: 'written_session',
      locationId: null,
      clientVersion: ClientVersion.make('web-test'),
    },
  })

  const task = yield* editor.client.WorkItems.CreateTask({
    payload: { title: 'Test-only task', description: '', priority: 'normal', targets: [] },
  })

  for (const sourceId of [Uuid.make(appReport.id), Uuid.make(questionReport.id)]) {
    const items = yield* editor.client.WorkItems.ListWorkItems({
      query: { sourceId, limit: PageLimit.make(1) },
    })

    yield* MoveSourceCommand.execute({
      actorId: editor.userId,
      itemId: items.data[0]!.id,
      targetId: task.id,
      sourceId,
    })
  }

  return {
    author,
    change: { actorId: editor.userId, itemId: task.id },
    questionReport: {
      type: questionReportSubmission,
      id: QuestionReportId.make(questionReport.id),
    } as const,
  }
})

const whileItsRowsAreHeld = <A, E, R>(authorId: UserId, change: Effect.Effect<A, E, R>) =>
  overlap(lockSubmissionsOf(authorId), change, {
    whileWaiting: purgeOriginalsOf(authorId).pipe(Effect.timeout('5 seconds')),
  })

integration('editorial changes and account data', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('changes the status of a task with several kinds alongside account cleanup', () =>
      Effect.gen(function* () {
        const { author, change, questionReport } = yield* taskOfOneAuthor
        const transaction = yield* Transaction

        yield* overlapInTurn(
          lockSubmission(questionReport),
          transaction.run(lockSubmissionsOf(author.userId)),
          ChangeWorkStatusCommand.execute({
            ...change,
            status: workStatusInProgress,
            reply: Option.none(),
            overrides: [],
          }),
        )

        const mine = yield* author.client.Submissions.GetMySubmissions({
          query: { limit: PageLimit.make(10) },
        })

        expect(mine.data.map(submission => submission.status)).toEqual(['in_review', 'in_review'])
      }),
    )

    it.effect('restores a redacted field alongside account data changes', () =>
      Effect.gen(function* () {
        const { authorId, redactionId, ids } = yield* scenario

        const [, refused] = yield* whileItsRowsAreHeld(
          authorId,
          Effect.flip(RestoreFieldCommand.execute({ ...ids, redactionId })),
        )

        expect(refused).toMatchObject({ reason: 'nothing_to_restore' })
      }),
    )

    it.effect('moves a report alongside account data changes', () =>
      Effect.gen(function* () {
        const { authorId, itemsOfSource, ids } = yield* scenario

        yield* whileItsRowsAreHeld(authorId, MoveSourceCommand.execute(ids))

        expect(yield* itemsOfSource).toEqual([ids.targetId])
      }),
    )

    it.effect('merges work items alongside account data changes', () =>
      Effect.gen(function* () {
        const { authorId, itemsOfSource, ids } = yield* scenario

        yield* whileItsRowsAreHeld(authorId, MergeWorkCommand.execute(ids))

        expect(yield* itemsOfSource).toEqual([ids.targetId])
      }),
    )
  })
})
