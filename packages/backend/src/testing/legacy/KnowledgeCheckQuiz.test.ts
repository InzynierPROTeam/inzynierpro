import {
  KnowledgeCheckDraftRef,
  KnowledgeChecksResponse,
} from '@inzpro/api-contracts/modules/knowledge-check-content/responses'
import {
  OralQuizChecksResponse,
  OralSessionQuestion,
  OralSessionQuizState,
  OralStudySession,
} from '@inzpro/api-contracts/modules/oral-study/responses'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { startTestApi, type TestApi, type TestVisitor } from '~backend/testing/legacy/ApiServer.js'
import {
  addFixtureOralCategory,
  addFixtureOralQuestion,
} from '~backend/testing/legacy/OralLearningFixtures.js'
import {
  createStudyFixture,
  studySessionSpecialization,
} from '~backend/testing/legacy/PreparationFixtures.js'
import {
  decodeBody,
  editorialAccess,
  expectRefusal,
  onboardedLearner,
  staffAccount,
} from '~backend/testing/legacy/WrittenQuestionEditing.js'

let api: TestApi

beforeAll(async () => {
  api = await startTestApi()
})

afterAll(() => api?.close())

const send = <Payload>(visitor: TestVisitor, path: string, method = 'GET', payload?: Payload) =>
  visitor.jar.fetch(new URL(`/api/v1/admin/oral-questions${path}`, api.baseUrl), {
    method,
    headers: { 'content-type': 'application/json' },
    body: payload ? JSON.stringify(payload) : null,
  })

const trueFalseCheck = {
  format: 'true_false',
  prompt: 'Test-only statement about the answer.',
  correctAnswer: false,
  explanation: paragraphs('Test-only check explanation'),
} as const

const questionFixture = async () => {
  const fixture = await createStudyFixture(studySessionSpecialization)
  const categoryId = await addFixtureOralCategory()
  const question = await addFixtureOralQuestion(fixture.pathId, categoryId, 1)

  return { fixture, categoryId, question }
}

const createCheck = (editor: TestVisitor, questionId: string) =>
  send(editor, `/${questionId}/knowledge-checks`, 'POST', trueFalseCheck).then(
    decodeBody(KnowledgeCheckDraftRef),
  )

const draftPath = ({ questionId, checkId, revisionId }: KnowledgeCheckDraftRef) =>
  `/${questionId}/knowledge-checks/${checkId}/drafts/${revisionId}`

const publishCheck = (editor: TestVisitor, draft: KnowledgeCheckDraftRef, oralRevisionId: string) =>
  send(editor, `${draftPath(draft)}/publication`, 'POST', {
    version: draft.version,
    oralRevisionId,
  })

const checks = (editor: TestVisitor, questionId: string) =>
  send(editor, `/${questionId}/knowledge-checks`).then(decodeBody(KnowledgeChecksResponse))

const expectNoContent = async (response: Response) =>
  expect(response.status, await response.clone().text()).toBe(204)

const finishedOralSession = async (setup: Awaited<ReturnType<typeof questionFixture>>) => {
  const learner = await onboardedLearner(api, setup.fixture)

  const session = await decodeBody(OralStudySession)(
    await learner.request('/oral/sessions', { categoryId: setup.categoryId, questionCount: 1 }),
  )

  const shown = await decodeBody(OralSessionQuestion)(
    await learner.request(`/oral/sessions/${session.id}/questions/1`),
  )

  await learner.request(`/oral/sessions/${session.id}/questions/1/self-assessment`, {
    oralRevisionId: shown.oralRevisionId,
    selfAssessment: 'easy',
  })
  await learner.request(`/oral/sessions/${session.id}/end`, {})

  const quizState = async () =>
    decodeBody(OralSessionQuizState)(await learner.request(`/oral/sessions/${session.id}/quiz`))

  const offeredFormats = async () => (await quizState()).availableFormats

  const drawQuiz = () =>
    learner.request(`/oral/sessions/${session.id}/quiz`, { formats: ['true_false'] })

  const quizCheck = async () => {
    const [check] = (
      await decodeBody(OralQuizChecksResponse)(
        await learner.request(`/oral/sessions/${session.id}/quiz/checks`),
      )
    ).data

    if (!check) {
      throw new Error('Expected a quiz check')
    }

    return check
  }

  const answerCheck = (optionId: string | undefined) =>
    learner.request(`/oral/sessions/${session.id}/quiz/checks/1/answer`, {
      optionIds: [optionId],
    })

  return { offeredFormats, quizState, drawQuiz, quizCheck, answerCheck }
}

test('publishes a new check bound to the current oral revision and offers it in the mini-quiz', async () => {
  const editor = await staffAccount(api, editorialAccess)
  const setup = await questionFixture()
  const { offeredFormats } = await finishedOralSession(setup)

  const draft = await createCheck(editor, setup.question.id)

  expect(await offeredFormats()).toEqual([])
  expect((await checks(editor, setup.question.id)).data).toMatchObject([
    { checkId: draft.checkId, published: null, draft: { version: 1 }, toReapprove: false },
  ])

  await expectNoContent(await publishCheck(editor, draft, setup.question.revisionId))

  expect((await checks(editor, setup.question.id)).data).toMatchObject([
    {
      checkId: draft.checkId,
      published: {
        revisionId: draft.revisionId,
        prompt: trueFalseCheck.prompt,
        options: [
          { text: 'Prawda', isCorrect: false },
          { text: 'Fałsz', isCorrect: true },
        ],
      },
      draft: null,
      toReapprove: false,
    },
  ])
  expect(await offeredFormats()).toEqual(['true_false'])
})

const publishNewCheck = async (
  editor: TestVisitor,
  question: { id: string; revisionId: string },
) => {
  const draft = await createCheck(editor, question.id)
  await expectNoContent(await publishCheck(editor, draft, question.revisionId))

  return draft
}

const checkPath = ({ questionId, checkId }: KnowledgeCheckDraftRef) =>
  `/${questionId}/knowledge-checks/${checkId}`

const withdraw = (editor: TestVisitor, check: KnowledgeCheckDraftRef, revisionId: string) =>
  send(editor, `${checkPath(check)}/revisions/${revisionId}/withdrawal`, 'POST', {
    reason: 'Test-only withdrawal reason',
  })

test('refuses an answer to a check withdrawn after the quiz was drawn', async () => {
  const editor = await staffAccount(api, editorialAccess)
  const setup = await questionFixture()
  const published = await publishNewCheck(editor, setup.question)
  const { drawQuiz, quizState, quizCheck, answerCheck } = await finishedOralSession(setup)
  await drawQuiz()
  const drawn = await quizCheck()

  await expectNoContent(await withdraw(editor, published, published.revisionId))

  expect(await quizCheck()).toMatchObject({ isWithdrawn: true, result: null })
  await expectRefusal(await answerCheck(drawn.options[0]?.id), 409, 'oral_quiz_check_withdrawn')
  expect((await quizState()).quiz).toMatchObject({
    checkCount: 1,
    answerableCount: 0,
    answeredCount: 0,
    isCompleted: true,
  })
})
