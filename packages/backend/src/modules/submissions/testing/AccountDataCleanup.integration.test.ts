import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { QuestionReportComment } from '@inzpro/domain/modules/submissions/question-report'
import {
  RecalledQuestionNote,
  RecalledQuestionText,
} from '@inzpro/domain/modules/submissions/recalled-question-set'
import {
  appReportSubmission,
  questionReportSubmission,
  recalledQuestionSetSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import {
  redactionFieldComment,
  redactionFieldNote,
  redactionFieldText,
} from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'

import { SubmissionReader } from '../application/ports/SubmissionReader.js'
import { SubmissionRepository } from '../application/ports/SubmissionRepository.js'
import { SubmissionRedactions } from '../application/SubmissionRedactions.js'
import { SubmissionsAccountData } from '../application/SubmissionsAccountData.js'
import * as SubmissionFixtures from './SubmissionFixtures.js'

const filled = Effect.gen(function* () {
  const submissionRepository = yield* SubmissionRepository
  const { pathId, revisionId } = yield* SubmissionFixtures.reportedQuestion
  const learner = yield* SubmissionFixtures.newAccount

  const question = yield* submissionRepository.addQuestionReport(
    learner,
    pathId,
    {
      ...SubmissionFixtures.questionReportOf(revisionId),
      comment: Option.some(QuestionReportComment.make('Test-only comment')),
    },
    SubmissionFixtures.received(1),
  )

  const app = yield* submissionRepository.addAppReport(
    learner,
    SubmissionFixtures.appReportOf(yield* SubmissionFixtures.uuid),
    SubmissionFixtures.received(2),
  )

  const set = yield* submissionRepository.addRecalledQuestionSet(
    learner,
    pathId,
    {
      ...SubmissionFixtures.recalledSetOf(yield* SubmissionFixtures.uuid),
      items: [
        {
          text: RecalledQuestionText.make('Omów odbiór robót.'),
          wordingCertainty: 'unsure',
          note: Option.some(RecalledQuestionNote.make('Test-only note')),
        },
      ],
    },
    SubmissionFixtures.received(3),
  )

  return {
    learner,
    fields: [
      {
        submission: { type: questionReportSubmission, id: Option.getOrThrow(question).id },
        field: { position: 0, field: redactionFieldComment },
      },
      {
        submission: { type: appReportSubmission, id: Option.getOrThrow(app).id },
        field: { position: 0, field: redactionFieldText },
      },
      {
        submission: { type: recalledQuestionSetSubmission, id: Option.getOrThrow(set).id },
        field: { position: 1, field: redactionFieldText },
      },
      {
        submission: { type: recalledQuestionSetSubmission, id: Option.getOrThrow(set).id },
        field: { position: 1, field: redactionFieldNote },
      },
    ] as const,
  }
})

integration('submission account data', shared => {
  shared.layer(examRuntime)(it => {
    for (const [index, name] of [
      'a question report comment',
      'an app report',
      'a recalled question',
      'a recalled question note',
    ].entries()) {
      it.effect(
        `cleans up ${name} alongside editorial changes`,
        () =>
          Effect.gen(function* () {
            const transaction = yield* Transaction
            const submissionRedactions = yield* SubmissionRedactions
            const submissionsAccountData = yield* SubmissionsAccountData
            const submissionReader = yield* SubmissionReader
            const { learner, fields } = yield* filled
            const { submission, field } = fields[index]!
            const itemId = yield* SubmissionFixtures.workItem

            const [redacted] = yield* overlap(
              submissionRedactions.redact(learner, itemId, submission, field),
              transaction.run(submissionsAccountData.forgetAccount(learner)),
            )

            const kept = yield* submissionReader.redactions(itemId, SubmissionFixtures.sentAt(0), {
              limit: PageLimit.make(10),
            })

            expect(Option.isSome(redacted)).toBe(true)
            expect(kept.data).toEqual([])
          }),
        60_000,
      )
    }
  })
})
