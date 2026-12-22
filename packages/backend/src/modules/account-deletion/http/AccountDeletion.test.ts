import type { ChangeDailyPlanSettingsPayload } from '@inzpro/api-contracts/modules/daily-plan/requests'
import { CurrentSessionResponse } from '@inzpro/api-contracts/modules/identity/responses'
import {
  AttemptQuestion,
  MockExamAttempt,
} from '@inzpro/api-contracts/modules/mock-exams/responses'
import { UnreadNotificationCountResponse } from '@inzpro/api-contracts/modules/notifications/responses'
import { OralDraftRef } from '@inzpro/api-contracts/modules/oral-content/responses'
import {
  OralQuizChecksResponse,
  OralStudySession,
} from '@inzpro/api-contracts/modules/oral-study/responses'
import { CompleteOnboardingPayload } from '@inzpro/api-contracts/modules/preparation/requests'
import { QualificationPathsResponse } from '@inzpro/api-contracts/modules/preparation/responses'
import { QualificationChecklist } from '@inzpro/api-contracts/modules/qualification-process/responses'
import { Ranking } from '@inzpro/api-contracts/modules/rankings/responses'
import {
  AppReportSubmission,
  ExamFeedback,
  QuestionReportSubmission,
  RecalledQuestionSetSubmission,
} from '@inzpro/api-contracts/modules/submissions/responses'
import { WorkPage } from '@inzpro/api-contracts/modules/work-items/responses'
import {
  SessionPreview,
  SessionQuestion,
  StudySession,
} from '@inzpro/api-contracts/modules/written-study/responses'
import {
  contentEditPermission,
  contentVerifyPermission,
  contentPublishPermission,
  teamManagePermission,
  workItemsHandlePermission,
} from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { DateTime, Option, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { catalogueTestTime } from '~backend/testing/Clock.js'
import {
  cleanUpFixtureAccount,
  rowsReferencingUser,
  withAccountCleanupWorker,
} from '~backend/testing/legacy/AccountDeletionFixtures.js'
import { startTestApi, type TestApi, type TestVisitor } from '~backend/testing/legacy/ApiServer.js'
import {
  awardFixtureXp,
  createFixtureExamSession,
} from '~backend/testing/legacy/LearningXpFixtures.js'
import { addFixtureBadgeNotification } from '~backend/testing/legacy/NotificationsFixtures.js'
import {
  addFixtureKnowledgeCheck,
  addFixtureOralCategory,
  addFixtureOralQuestion,
  oralKnowledgeCheckStatistics,
  oralSelfAssessmentStatistics,
  startFixtureOralLearningRound,
} from '~backend/testing/legacy/OralLearningFixtures.js'
import { technicalConfiguration, technicalPathA } from '~backend/testing/legacy/Preparation.js'
import {
  createStudyFixture,
  studySessionSpecialization,
} from '~backend/testing/legacy/PreparationFixtures.js'
import { setFixtureStaffAccess } from '~backend/testing/legacy/StaffFixtures.js'
import { qualifyFixtureDay } from '~backend/testing/legacy/StreakFixtures.js'
import {
  changeFixtureAppReportStatus,
  submissionAuthor,
} from '~backend/testing/legacy/SubmissionsFixtures.js'
import {
  addFixtureQuestion,
  startFixtureLearningRound,
  writtenAnswerOptionStatistics,
  writtenQuestionStatistics,
} from '~backend/testing/legacy/WrittenLearningFixtures.js'
import { draftContent } from '~backend/testing/legacy/WrittenQuestionEditing.js'

let api: TestApi

beforeAll(async () => {
  api = await startTestApi()
})

afterAll(() => api.close())

const uniqueEmail = () => `account-deletion-${SecureRandom.uuidV7Unsafe()}@example.com`

const decode =
  <T, E>(schema: Schema.Codec<T, E>) =>
  async (response: Response) => {
    expect(response.status, await response.clone().text()).toBe(200)

    return Schema.decodeUnknownSync(Schema.toCodecJson(schema))(await response.json())
  }

const signedIn = async (email: string) => {
  const visitor = api.visitor()

  expect((await visitor.sendCode(email)).error).toBeNull()
  expect((await visitor.signIn(email, api.lastCodeFor(email))).error).toBeNull()

  const { user } = await decode(CurrentSessionResponse)(await visitor.session())

  return { ...visitor, userId: user.id }
}

const request = (visitor: TestVisitor, path: string, init?: RequestInit) =>
  visitor.jar.fetch(new URL(`/api/v1${path}`, api.baseUrl), init)

const send = <Body>(visitor: TestVisitor, method: string, path: string, body?: Body) =>
  request(visitor, path, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const succeeded = async (response: Response) => {
  expect(response.status, await response.clone().text()).toBe(200)
}

const deleteAccount = (visitor: TestVisitor) =>
  request(visitor, '/account-deletion/account', { method: 'DELETE' })

const accountDeleted = { status: 403, code: 'ACCOUNT_DELETED' }

const filledOnlyByGoogleSignIn = ['auth_accounts']

const remainingRows = async (userId: UserId) =>
  Object.values(await rowsReferencingUser(userId)).reduce((total, count) => total + count, 0)

const emptyTables = (counts: Readonly<Record<string, number>>) =>
  Object.entries(counts)
    .filter(([, count]) => count === 0)
    .map(([table]) => table)

const onboarded = async (
  learner: TestVisitor,
  configuration: typeof CompleteOnboardingPayload.Encoded,
) => succeeded(await send(learner, 'POST', '/preparation/onboarding', configuration))

const dailyPlanOfTwoQuestions = {
  preference: { mode: 'daily_count', dailyQuestionCount: 2 },
  expectedVersion: 1,
} satisfies typeof ChangeDailyPlanSettingsPayload.Encoded

const isolatedStudyPath = async () => {
  const fixture = await createStudyFixture(studySessionSpecialization)
  await addFixtureQuestion(fixture.pathId, fixture.documentId)

  const categoryId = await addFixtureOralCategory()
  const oralQuestion = await addFixtureOralQuestion(fixture.pathId, categoryId, 1)

  const knowledgeCheck = await addFixtureKnowledgeCheck(
    oralQuestion.id,
    oralQuestion.revisionId,
    'true_false',
    [
      { text: 'Prawda', isCorrect: true },
      { text: 'Fałsz', isCorrect: false },
    ],
  )

  return { ...fixture, categoryId, oralQuestion, knowledgeCheck }
}

const studyOnIsolatedPath = async (learner: TestVisitor & { readonly userId: UserId }) => {
  const path = await isolatedStudyPath()
  const study = `/study/paths/${path.pathId}`

  await onboarded(learner, Schema.encodeSync(CompleteOnboardingPayload)(path.config))

  const preview = await decode(SessionPreview)(
    await request(learner, `${study}/preview?documentId=${path.documentId}`),
  )

  const writtenSession = await decode(StudySession)(
    await send(learner, 'POST', `${study}/sessions`, {
      documentId: path.documentId,
      questionCount: preview.availableQuestionCount,
      questionSelection: preview.questionSelection,
    }),
  )

  const writtenQuestion = await decode(SessionQuestion)(
    await request(learner, `${study}/sessions/${writtenSession.id}/questions/1`),
  )

  await succeeded(
    await send(learner, 'POST', `${study}/sessions/${writtenSession.id}/questions/1/answer`, {
      questionRevisionId: writtenQuestion.questionRevisionId,
      answerId: writtenQuestion.answers[0]!.id,
    }),
  )
  await succeeded(
    await send(learner, 'PUT', `${study}/daily-plan/settings`, dailyPlanOfTwoQuestions),
  )
  await startFixtureLearningRound(learner.userId, path.pathId, 2)

  const oralSession = await decode(OralStudySession)(
    await send(learner, 'POST', `${study}/oral/sessions`, {
      categoryId: path.categoryId,
      questionCount: 1,
    }),
  )

  const oralQuestionPath = `${study}/oral/sessions/${oralSession.id}/questions/1`

  await succeeded(
    await send(learner, 'POST', `${oralQuestionPath}/self-assessment`, {
      oralRevisionId: path.oralQuestion.revisionId,
      selfAssessment: 'easy',
    }),
  )
  await succeeded(await send(learner, 'POST', `${study}/oral/sessions/${oralSession.id}/end`, {}))
  await succeeded(
    await send(learner, 'POST', `${study}/oral/sessions/${oralSession.id}/quiz`, {
      formats: ['true_false'],
    }),
  )

  const {
    data: [check],
  } = await decode(OralQuizChecksResponse)(
    await request(learner, `${study}/oral/sessions/${oralSession.id}/quiz/checks`),
  )

  await succeeded(
    await send(learner, 'POST', `${study}/oral/sessions/${oralSession.id}/quiz/checks/1/answer`, {
      optionIds: [check!.options[0]!.id],
    }),
  )
  await succeeded(await send(learner, 'PUT', `${study}/oral/favorites/${path.oralQuestion.id}`))
  await succeeded(
    await send(learner, 'PUT', `${study}/oral/notes/${path.oralQuestion.id}`, {
      text: 'Prywatna notatka ustna',
    }),
  )
  await succeeded(
    await send(learner, 'PUT', `${study}/oral/daily-plan/settings`, dailyPlanOfTwoQuestions),
  )
  await startFixtureOralLearningRound(learner.userId, path.pathId, 2)

  const questionReport = await decode(QuestionReportSubmission)(
    await send(learner, 'POST', `/submissions/paths/${path.pathId}/question-reports`, {
      target: { kind: 'written_question', revisionId: writtenQuestion.questionRevisionId },
      kind: 'wrong_answer',
      comment: null,
      location: 'written_session',
      locationId: writtenSession.id,
      clientVersion: 'web-test',
    }),
  )

  const anonymousStatistics = async () => ({
    writtenQuestion: await writtenQuestionStatistics(writtenQuestion.questionRevisionId),
    writtenAnswerOption: await writtenAnswerOptionStatistics(writtenQuestion.questionRevisionId),
    oralSelfAssessment: await oralSelfAssessmentStatistics(path.oralQuestion.revisionId),
    oralKnowledgeCheck: await oralKnowledgeCheckStatistics(path.knowledgeCheck.revisionId),
  })

  return { questionReport, anonymousStatistics, studyPath: path }
}

const prepareOnTechnicalPath = async (learner: TestVisitor) => {
  await onboarded(learner, technicalConfiguration)

  const attempt = await decode(MockExamAttempt)(
    await send(learner, 'POST', `/mock-exams/paths/${technicalPathA}/attempts`),
  )

  const { questionId } = await decode(AttemptQuestion)(
    await request(
      learner,
      `/mock-exams/paths/${technicalPathA}/attempts/${attempt.id}/questions/1`,
    ),
  )

  await succeeded(
    await send(learner, 'PUT', `/study/paths/${technicalPathA}/favorites/${questionId}`),
  )
  await succeeded(
    await send(learner, 'PUT', `/study/paths/${technicalPathA}/notes/${questionId}`, {
      text: 'Prywatna notatka',
    }),
  )

  const process = `/qualification-process/paths/${technicalPathA}`

  const checklist = await decode(QualificationChecklist)(
    await request(learner, `${process}/checklist`),
  )

  await succeeded(
    await send(
      learner,
      'PUT',
      `${process}/checklists/${checklist.id}/items/${checklist.entries[0]!.id}/tick`,
    ),
  )

  await decode(ExamFeedback)(
    await send(learner, 'PUT', `/submissions/paths/${technicalPathA}/exam-feedback/written`, {
      examSessionId: technicalConfiguration.examSessionId,
      step: 'nps',
      answers: {
        declaredResult: null,
        difficulty: null,
        usefulness: null,
        npsScore: 9,
        opinion: null,
        opinionQuoteConsent: false,
        suggestions: null,
      },
    }),
  )

  return decode(RecalledQuestionSetSubmission)(
    await send(learner, 'POST', `/submissions/paths/${technicalPathA}/recalled-question-sets`, {
      examSessionId: technicalConfiguration.examSessionId,
      districtChamberId: null,
      examPart: 'oral',
      examDate: null,
      items: [
        { text: 'Omów odbiór robót zanikających.', wordingCertainty: 'verbatim', note: null },
      ],
    }),
  )
}

const keepStreakForAWeek = async (userId: UserId) => {
  for (let days = 7; days >= 1; days--) {
    await qualifyFixtureDay(userId, DateTime.subtract(catalogueTestTime, { days }))
  }

  await qualifyFixtureDay(userId, catalogueTestTime)
}

const studiedLearner = async (email: string) => {
  const learner = await signedIn(email)
  const recalledQuestionSet = await prepareOnTechnicalPath(learner)
  const { questionReport, anonymousStatistics, studyPath } = await studyOnIsolatedPath(learner)

  const appReport = await decode(AppReportSubmission)(
    await send(learner, 'POST', '/submissions/app-reports', {
      category: 'idea',
      text: 'Przydałby się tryb ciemny w raportach.',
      pageUrl: 'https://app.inzynierpro.pl/profil',
      clientVersion: 'web-test',
    }),
  )

  await awardFixtureXp([
    {
      userId: learner.userId,
      amount: 25,
      awardedAt: '2026-11-10T10:00:00.000Z',
      examSessionId: technicalConfiguration.examSessionId,
    },
  ])
  await keepStreakForAWeek(learner.userId)
  await succeeded(await request(learner, '/streak'))
  await addFixtureBadgeNotification(
    learner.userId,
    'first_written_session',
    '2026-11-12T10:00:00.000Z',
  )
  await setFixtureStaffAccess(
    learner.userId,
    {
      role: staffRole,
      permissions: [
        teamManagePermission,
        workItemsHandlePermission,
        contentEditPermission,
        contentVerifyPermission,
        contentPublishPermission,
      ],
    },
    learner.userId,
  )
  await succeeded(
    await send(learner, 'POST', '/admin/written-questions', {
      documentId: studyPath.documentId,
      pathIds: [studyPath.pathId],
      ...draftContent(),
    }),
  )

  const oralDraft = await decode(OralDraftRef)(
    await send(learner, 'POST', '/admin/oral-questions', {
      categoryId: studyPath.categoryId,
      body: paragraphs('Test-only oral question by the account'),
      answer: paragraphs('Test-only practical answer'),
      references: [],
    }),
  )

  const oralDraftPath = `/admin/oral-questions/${oralDraft.questionId}/drafts/${oralDraft.revisionId}`

  const verified = await send(learner, 'PUT', `${oralDraftPath}/verification`, {
    version: oralDraft.version,
    verification: { kind: 'expert', reasoning: 'Test-only editorial verification' },
  })

  expect(verified.status, await verified.text()).toBe(204)

  const published = await send(learner, 'POST', `${oralDraftPath}/publication`, {
    version: oralDraft.version,
    changeKind: null,
  })

  expect(published.status, await published.text()).toBe(200)

  await succeeded(
    await send(learner, 'POST', `/admin/oral-questions/${oralDraft.questionId}/knowledge-checks`, {
      format: 'true_false',
      prompt: 'Test-only knowledge check by the account',
      correctAnswer: true,
      explanation: paragraphs('Test-only check explanation'),
    }),
  )

  return {
    ...learner,
    submissions: [questionReport, recalledQuestionSet, appReport],
    appReportId: appReport.id,
    anonymousStatistics,
  }
}

describe('account deletion', () => {
  test('signs every session out at once and refuses that e-mail until cleanup', async () => {
    const email = uniqueEmail()
    const phone = await signedIn(email)
    const laptop = await signedIn(email)
    const pendingCode = api.visitor()

    expect((await pendingCode.sendCode(email)).error).toBeNull()

    const code = api.lastCodeFor(email)

    expect((await deleteAccount(phone)).status).toBe(204)

    expect(await (await phone.session()).json()).toBeNull()
    expect(await (await laptop.session()).json()).toBeNull()
    expect((await pendingCode.signIn(email, code)).error).toMatchObject(accountDeleted)
    expect((await api.visitor().sendCode(email)).error).toMatchObject(accountDeleted)
  })

  test('removes the account from rankings and its public profile at once', async () => {
    const deleted = await signedIn(uniqueEmail())
    const viewer = await signedIn(uniqueEmail())
    const examSessionId = await createFixtureExamSession()

    await awardFixtureXp([
      {
        userId: deleted.userId,
        amount: 40,
        awardedAt: '2026-11-10T10:00:00.000Z',
        examSessionId,
      },
      { userId: viewer.userId, amount: 10, awardedAt: '2026-11-10T11:00:00.000Z', examSessionId },
    ])

    const sessionRanking = async () =>
      decode(Ranking)(await request(viewer, `/rankings/exam-sessions/${examSessionId}`))

    expect((await sessionRanking()).entries.map(entry => entry.userId)).toEqual([
      deleted.userId,
      viewer.userId,
    ])
    expect((await request(viewer, `/users/${deleted.userId}/profile`)).status).toBe(200)

    expect((await deleteAccount(deleted)).status).toBe(204)

    const ranking = await sessionRanking()

    expect(ranking.entries.map(entry => entry.userId)).toEqual([viewer.userId])
    expect(ranking.viewer?.position).toBe(1)
    expect((await request(viewer, `/users/${deleted.userId}/profile`)).status).toBe(404)
  })

  test('stops notifications to the account while cleanup is pending', async () => {
    const learner = await studiedLearner(uniqueEmail())
    const { notifications } = await rowsReferencingUser(learner.userId)

    expect((await deleteAccount(learner)).status).toBe(204)

    await changeFixtureAppReportStatus(learner.appReportId, 'resolved')
    await addFixtureBadgeNotification(
      learner.userId,
      'first_passed_mock_exam',
      '2026-11-13T10:00:00.000Z',
    )

    expect((await rowsReferencingUser(learner.userId)).notifications).toBe(notifications)
  })

  test('cleanup removes every private record, keeps anonymized submissions and statistics, and frees the e-mail', async () => {
    const email = uniqueEmail()
    const learner = await studiedLearner(email)
    const queue = '/admin/work-items'

    const [item] = (
      await decode(WorkPage)(await request(learner, queue + '?sourceId=' + learner.appReportId))
    ).data

    if (!item) {
      throw new Error('Missing work item for the app report')
    }

    const path = queue + '/' + item.id
    await succeeded(await send(learner, 'POST', path + '/assign', { assigneeId: learner.userId }))
    await succeeded(
      await send(learner, 'POST', path + '/redact', {
        sourceId: learner.appReportId,
        field: 'text',
        position: 0,
      }),
    )
    const statisticsBefore = await learner.anonymousStatistics()

    expect(emptyTables(await rowsReferencingUser(learner.userId))).toEqual([
      ...filledOnlyByGoogleSignIn,
      'fragment_impact_decisions',
      'reference_check_verifications',
    ])
    expect(Object.values(statisticsBefore).filter(rows => rows.length === 0)).toEqual([])

    expect((await deleteAccount(learner)).status).toBe(204)

    await cleanUpFixtureAccount(learner.userId)
    await cleanUpFixtureAccount(learner.userId)

    const after = await rowsReferencingUser(learner.userId)

    expect(Object.entries(after).filter(([, count]) => count > 0)).toEqual([])

    for (const submission of learner.submissions) {
      expect(await submissionAuthor(submission)).toEqual(Option.some(Option.none()))
    }

    expect(await learner.anonymousStatistics()).toEqual(statisticsBefore)

    const returning = await signedIn(email)

    expect(returning.userId).not.toBe(learner.userId)
    expect(
      (await decode(QualificationPathsResponse)(await request(returning, '/preparation/paths')))
        .data,
    ).toEqual([])
    expect(
      await decode(UnreadNotificationCountResponse)(
        await request(returning, '/notifications/unread-count'),
      ),
    ).toEqual({ unreadCount: 0 })
  })

  test('cleanup leaves an account that never asked to be deleted untouched', async () => {
    const learner = await studiedLearner(uniqueEmail())
    const before = await rowsReferencingUser(learner.userId)

    await cleanUpFixtureAccount(learner.userId)

    expect(await rowsReferencingUser(learner.userId)).toEqual(before)
    expect((await learner.session()).status).toBe(200)
  })

  test('the worker cleans up the account from the job queued by its deletion', async () => {
    const email = uniqueEmail()
    const learner = await studiedLearner(email)

    expect((await deleteAccount(learner)).status).toBe(204)

    await withAccountCleanupWorker(() =>
      expect.poll(() => remainingRows(learner.userId), { timeout: 10_000 }).toBe(0),
    )

    expect((await signedIn(email)).userId).not.toBe(learner.userId)
  })
})
