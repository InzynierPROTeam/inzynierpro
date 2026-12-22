import { NotificationsResponse } from '@inzpro/api-contracts/modules/notifications/responses'
import { CompleteOnboardingPayload } from '@inzpro/api-contracts/modules/preparation/requests'
import type { SubmitAppReportPayload } from '@inzpro/api-contracts/modules/submissions/requests'
import {
  AppReportSubmission,
  MySubmissionsResponse,
  QuestionReportSubmission,
  RecalledQuestionSetSubmission,
} from '@inzpro/api-contracts/modules/submissions/responses'
import { AppReportId } from '@inzpro/domain/modules/submissions/app-report'
import { RecalledQuestionSetId } from '@inzpro/domain/modules/submissions/recalled-question-set'
import {
  appReportSubmission,
  EditorReply,
  recalledQuestionSetSubmission,
  type SubmissionStatus,
} from '@inzpro/domain/modules/submissions/submission'
import { Effect, Exit, Layer, Option, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { SqlError } from 'effect/sql'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { Transaction } from '~backend/database/Transaction.js'
import { NotificationsRepository } from '~backend/modules/notifications/application/NotificationsRepository.js'
import { ReportResolvedNotificationsService } from '~backend/modules/notifications/application/ReportResolvedNotificationsService.js'
import { SubmissionNotFound } from '~backend/modules/submissions/domain/Errors.js'
import * as SubmissionsRepositoryPostgres from '~backend/modules/submissions/infrastructure/SqlSubmissionsRepository.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { testDatabaseLayer } from '~backend/testing/DatabaseLayer.js'
import { startTestApi, type TestApi, type TestVisitor } from '~backend/testing/legacy/ApiServer.js'
import {
  learningRequest,
  loginForPreparation,
  technicalConfiguration,
  technicalPathA,
} from '~backend/testing/legacy/Preparation.js'
import { createStudyFixture } from '~backend/testing/legacy/PreparationFixtures.js'
import { runFixture } from '~backend/testing/legacy/RunFixture.js'
import { changeFixtureQuestionReportStatus } from '~backend/testing/legacy/SubmissionsFixtures.js'
import { addFixtureQuestion } from '~backend/testing/legacy/WrittenLearningFixtures.js'

import { changeSubmissionStatus } from './ChangeSubmissionStatusCommand.js'
import { SubmissionStatusService } from './SubmissionStatusService.js'

let api: TestApi

beforeAll(async () => {
  api = await startTestApi()
})

afterAll(() => api.close())

const decodeAppReport = Schema.decodeUnknownSync(Schema.toCodecJson(AppReportSubmission))
const decodeMySubmissions = Schema.decodeUnknownSync(Schema.toCodecJson(MySubmissionsResponse))
const decodeNotifications = Schema.decodeUnknownSync(Schema.toCodecJson(NotificationsResponse))

const getJson = async (visitor: TestVisitor, path: string) => {
  const response = await visitor.jar.fetch(new URL(`/api/v1${path}`, api.baseUrl))

  expect(response.status, await response.clone().text()).toBe(200)

  return response.json()
}

const notificationsOf = async (visitor: TestVisitor) =>
  decodeNotifications(await getJson(visitor, '/notifications?limit=100')).data

const mySubmissionsOf = async (visitor: TestVisitor) =>
  decodeMySubmissions(await getJson(visitor, '/submissions/mine')).data

const appReportBody: typeof SubmitAppReportPayload.Encoded = {
  category: 'bug',
  text: 'Licznik pytań pokazuje zero po zakończeniu sesji.',
  pageUrl: 'https://app.inzynierpro.pl/pisemny',
  clientVersion: 'web-test',
}

const submittedAppReport = async (visitor: TestVisitor) => {
  const response = await visitor.jar.fetch(
    new URL('/api/v1/submissions/app-reports', api.baseUrl),
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(appReportBody),
    },
  )

  expect(response.status, await response.clone().text()).toBe(200)

  return decodeAppReport(await response.json())
}

const submittedQuestionReport = async (visitor: TestVisitor) => {
  const fixture = await createStudyFixture()
  const question = await addFixtureQuestion(fixture.pathId, fixture.documentId)

  await learningRequest(
    api,
    visitor,
    '/onboarding',
    Schema.encodeSync(CompleteOnboardingPayload)(fixture.config),
  )

  const response = await visitor.jar.fetch(
    new URL(`/api/v1/submissions/paths/${fixture.pathId}/question-reports`, api.baseUrl),
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        target: { kind: 'written_question', revisionId: question.revisionId },
        kind: 'wrong_answer',
        comment: null,
        location: 'written_session',
        locationId: null,
        clientVersion: 'web-test',
      }),
    },
  )

  expect(response.status, await response.clone().text()).toBe(200)

  return Schema.decodeUnknownSync(Schema.toCodecJson(QuestionReportSubmission))(
    await response.json(),
  )
}

const submittedRecalledQuestionSet = async (visitor: TestVisitor) => {
  expect((await learningRequest(api, visitor, '/onboarding', technicalConfiguration)).status).toBe(
    200,
  )

  const response = await visitor.jar.fetch(
    new URL(`/api/v1/submissions/paths/${technicalPathA}/recalled-question-sets`, api.baseUrl),
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        examSessionId: technicalConfiguration.examSessionId,
        districtChamberId: null,
        examPart: 'oral',
        examDate: null,
        items: [
          {
            text: 'Omów zasady odbioru robót zanikających.',
            wordingCertainty: 'verbatim',
            note: null,
          },
        ],
      }),
    },
  )

  expect(response.status, await response.clone().text()).toBe(200)

  return Schema.decodeUnknownSync(Schema.toCodecJson(RecalledQuestionSetSubmission))(
    await response.json(),
  )
}

const failingNotificationsLayer = Layer.succeed(
  NotificationsRepository,
  NotificationsRepository.of({
    add: () =>
      Effect.fail(
        new InfrastructureError({
          service: 'ChangeSubmissionStatusCommand.test',
          cause: new SqlError.SqlError({
            reason: new SqlError.UnknownError({ cause: 'test-only failure' }),
          }),
        }),
      ),
    addToEach: () => Effect.void,
    markRead: () => Effect.succeed(false),
    markAllRead: () => Effect.void,
    deleteAccountNotifications: () => Effect.void,
  }),
)

const changeAppReportStatus = (
  id: string,
  status: SubmissionStatus,
  editorReply: string | null = null,
) =>
  runFixture(
    changeSubmissionStatus(
      { type: appReportSubmission, id: AppReportId.make(id) },
      status,
      Option.map(Option.fromNullOr(editorReply), reply => EditorReply.make(reply)),
    ),
  )

describe('report resolved notifications', () => {
  test('resolving a report notifies its author with the editor reply', async () => {
    const learner = await loginForPreparation(api)
    const report = await submittedAppReport(learner)

    await changeAppReportStatus(report.id, 'resolved', 'Poprawiliśmy licznik.')

    expect(await mySubmissionsOf(learner)).toMatchObject([
      { id: report.id, status: 'resolved', editorReply: 'Poprawiliśmy licznik.' },
    ])
    expect(await notificationsOf(learner)).toEqual([
      {
        kind: 'report_resolved',
        id: expect.any(String),
        submission: {
          type: 'app_report',
          id: report.id,
          status: 'resolved',
          editorReply: 'Poprawiliśmy licznik.',
        },
        createdAt: expect.any(String),
        readAt: null,
      },
    ])
  })

  test('rejecting a report without a reply notifies its author without one', async () => {
    const learner = await loginForPreparation(api)
    const report = await submittedAppReport(learner)

    await changeAppReportStatus(report.id, 'rejected')

    expect(await notificationsOf(learner)).toMatchObject([
      { kind: 'report_resolved', submission: { status: 'rejected', editorReply: null } },
    ])
  })

  test('a report taken into review or returned to received notifies nobody', async () => {
    const learner = await loginForPreparation(api)
    const report = await submittedAppReport(learner)

    await changeAppReportStatus(report.id, 'in_review')
    await changeAppReportStatus(report.id, 'received')

    expect(await mySubmissionsOf(learner)).toMatchObject([{ id: report.id, status: 'received' }])
    expect(await notificationsOf(learner)).toEqual([])
  })

  test('each change to resolved or rejected notifies once, a repeated status does not', async () => {
    const learner = await loginForPreparation(api)
    const report = await submittedAppReport(learner)

    await changeAppReportStatus(report.id, 'resolved')
    await changeAppReportStatus(report.id, 'resolved', 'Poprawiliśmy licznik.')

    expect(await mySubmissionsOf(learner)).toMatchObject([
      { status: 'resolved', editorReply: 'Poprawiliśmy licznik.' },
    ])
    expect(await notificationsOf(learner)).toMatchObject([
      { submission: { status: 'resolved', editorReply: null } },
    ])

    await changeAppReportStatus(report.id, 'rejected', 'To jednak zamierzone działanie.')

    expect(await notificationsOf(learner)).toMatchObject([
      { submission: { status: 'rejected', editorReply: 'To jednak zamierzone działanie.' } },
      { submission: { status: 'resolved', editorReply: null } },
    ])
  })

  test('a resolved question report names the question report it resolves', async () => {
    const learner = await loginForPreparation(api)
    const report = await submittedQuestionReport(learner)

    await changeFixtureQuestionReportStatus(report.id, 'resolved', 'Poprawiliśmy klucz odpowiedzi.')

    expect(await notificationsOf(learner)).toMatchObject([
      {
        kind: 'report_resolved',
        submission: {
          type: 'question_report',
          id: report.id,
          status: 'resolved',
          editorReply: 'Poprawiliśmy klucz odpowiedzi.',
        },
      },
    ])
  })

  test('a rejected recalled question set names the set it rejects', async () => {
    const learner = await loginForPreparation(api)
    const recalledSet = await submittedRecalledQuestionSet(learner)

    await runFixture(
      changeSubmissionStatus(
        { type: recalledQuestionSetSubmission, id: RecalledQuestionSetId.make(recalledSet.id) },
        'rejected',
        Option.some(EditorReply.make('Te pytania mamy już w bazie.')),
      ),
    )

    expect(await mySubmissionsOf(learner)).toMatchObject([
      { id: recalledSet.id, status: 'rejected', editorReply: 'Te pytania mamy już w bazie.' },
    ])
    expect(await notificationsOf(learner)).toMatchObject([
      {
        kind: 'report_resolved',
        submission: {
          type: 'recalled_question_set',
          id: recalledSet.id,
          status: 'rejected',
          editorReply: 'Te pytania mamy już w bazie.',
        },
      },
    ])
  })

  test('only the author of the report is notified', async () => {
    const learner = await loginForPreparation(api)
    const other = await loginForPreparation(api)
    const report = await submittedAppReport(learner)

    await changeAppReportStatus(report.id, 'resolved')

    expect(await notificationsOf(learner)).toHaveLength(1)
    expect(await notificationsOf(other)).toEqual([])
  })

  test('a failed notification keeps the earlier status, and a retry resolves and notifies', async () => {
    const learner = await loginForPreparation(api)
    const report = await submittedAppReport(learner)

    const exit = await Effect.runPromiseExit(
      changeSubmissionStatus(
        { type: appReportSubmission, id: AppReportId.make(report.id) },
        'resolved',
        Option.none(),
      ).pipe(
        Effect.provide(
          SubmissionStatusService.layer.pipe(
            Layer.provide(
              ReportResolvedNotificationsService.layer.pipe(
                Layer.provide(failingNotificationsLayer),
              ),
            ),
            Layer.provideMerge(
              Layer.mergeAll(Transaction.layer, SubmissionsRepositoryPostgres.layer),
            ),
            Layer.provideMerge(testDatabaseLayer),
          ),
        ),
        Effect.scoped,
      ),
    )

    expect(Exit.isFailure(exit)).toBe(true)
    expect(JSON.stringify(exit)).toContain('InfrastructureError')
    expect(await mySubmissionsOf(learner)).toMatchObject([{ id: report.id, status: 'received' }])
    expect(await notificationsOf(learner)).toEqual([])

    await changeAppReportStatus(report.id, 'resolved')

    expect(await mySubmissionsOf(learner)).toMatchObject([{ id: report.id, status: 'resolved' }])
    expect(await notificationsOf(learner)).toHaveLength(1)
  })

  test('changing the status of an unknown submission fails', async () => {
    await expect(
      changeAppReportStatus(SecureRandom.uuidV7Unsafe(), 'resolved'),
    ).rejects.toBeInstanceOf(SubmissionNotFound)
  })
})
