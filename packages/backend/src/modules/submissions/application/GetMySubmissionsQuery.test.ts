import { describe, expect, it } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import {
  appReportSubmission,
  questionReportSubmission,
  recalledQuestionSetSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import { Effect, Layer, Option } from 'effect'
import { PublishedQuestionRevisions } from '~backend/modules/learning-content/public.js'
import { ExamCalendar } from '~backend/modules/qualifications/public.js'

import {
  appReport,
  examSession,
  questionReport,
  recalledSet,
  userId,
} from '../testing/SubmissionSamples.js'
import * as GetMySubmissionsQuery from './GetMySubmissionsQuery.js'
import { SubmissionReader } from './ports/SubmissionReader.js'

describe('GetMySubmissionsQuery', () => {
  it.effect('reports each submission of the page in its order', () =>
    Effect.gen(function* () {
      const page = yield* GetMySubmissionsQuery.execute({
        userId,
        page: { limit: PageLimit.make(3) },
      })

      expect(page).toEqual({
        data: [
          { type: appReportSubmission, reported: appReport },
          {
            type: questionReportSubmission,
            reported: { report: questionReport, questionText: Option.none() },
          },
          {
            type: recalledQuestionSetSubmission,
            reported: { set: recalledSet, examSession, districtChamber: Option.none() },
          },
        ],
        meta: { hasMore: false },
      })
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          Layer.mock(SubmissionReader)({
            mySubmissions: () =>
              Effect.succeed({
                data: [
                  { type: appReportSubmission, report: appReport },
                  { type: questionReportSubmission, report: questionReport },
                  { type: recalledQuestionSetSubmission, set: recalledSet },
                ] as const,
                meta: { hasMore: false },
              }),
          }),
          Layer.mock(PublishedQuestionRevisions)({ texts: () => Effect.succeed([]) }),
          Layer.mock(ExamCalendar)({ findSession: () => Effect.succeedSome(examSession) }),
        ),
      ),
    ),
  )
})
