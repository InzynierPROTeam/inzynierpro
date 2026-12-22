import {
  KnowledgeCheckCatalogueResponse,
  KnowledgeCheckDraftRef,
  KnowledgeChecksResponse,
} from '@inzpro/api-contracts/modules/knowledge-check-content/responses'
import { OralDraftRef } from '@inzpro/api-contracts/modules/oral-content/responses'
import {
  OralQuizChecksResponse,
  OralSessionQuestion,
  OralSessionQuizState,
  OralStudySession,
} from '@inzpro/api-contracts/modules/oral-study/responses'
import { contentPublishPermission, type UserAccess } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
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

const publisherAccess = {
  role: staffRole,
  permissions: [contentPublishPermission],
} satisfies UserAccess

const publishNewCheck = async (
  editor: TestVisitor,
  question: { id: string; revisionId: string },
) => {
  const draft = await createCheck(editor, question.id)
  await expectNoContent(await publishCheck(editor, draft, question.revisionId))

  return draft
}

const onlyCheck = async (editor: TestVisitor, questionId: string) => {
  const [check] = (await checks(editor, questionId)).data

  if (!check) {
    throw new Error('Expected a knowledge check')
  }

  return check
}

const checkPath = ({ questionId, checkId }: KnowledgeCheckDraftRef) =>
  `/${questionId}/knowledge-checks/${checkId}`

const openCheckDraft = (editor: TestVisitor, check: KnowledgeCheckDraftRef) =>
  send(editor, `${checkPath(check)}/draft`, 'POST').then(decodeBody(KnowledgeCheckDraftRef))

const saveCheck = (editor: TestVisitor, draft: KnowledgeCheckDraftRef, prompt: string) =>
  send(editor, draftPath(draft), 'PUT', { ...trueFalseCheck, prompt, version: draft.version })

const discardCheck = (editor: TestVisitor, draft: KnowledgeCheckDraftRef) =>
  send(editor, `${draftPath(draft)}?version=${draft.version}`, 'DELETE')

const reapprove = (
  editor: TestVisitor,
  check: KnowledgeCheckDraftRef,
  revisionId: string,
  oralRevisionId: string,
) =>
  send(editor, `${checkPath(check)}/revisions/${revisionId}/reapproval`, 'POST', {
    oralRevisionId,
  })

const withdraw = (editor: TestVisitor, check: KnowledgeCheckDraftRef, revisionId: string) =>
  send(editor, `${checkPath(check)}/revisions/${revisionId}/withdrawal`, 'POST', {
    reason: 'Test-only withdrawal reason',
  })

const publishSubstantiveAnswer = async (editor: TestVisitor, questionId: string) => {
  const draft = await decodeBody(OralDraftRef)(await send(editor, `/${questionId}/draft`, 'POST'))

  const saved = await decodeBody(OralDraftRef)(
    await send(editor, `/${questionId}/drafts/${draft.revisionId}`, 'PUT', {
      body: paragraphs('Test oral question'),
      answer: paragraphs('A substantively different answer'),
      references: [],
      version: draft.version,
    }),
  )

  const path = `/${questionId}/drafts/${saved.revisionId}`

  await expectNoContent(
    await send(editor, `${path}/verification`, 'PUT', {
      version: saved.version,
      verification: { kind: 'expert', reasoning: 'Verified by practical judgement.' },
    }),
  )

  const published = await send(editor, `${path}/publication`, 'POST', {
    version: saved.version,
    changeKind: 'substantive',
  })

  expect(await published.json()).toEqual({ workItemId: null })

  return saved.revisionId
}

test('keeps one draft per check, rejects a stale save and removes a never published check on discard', async () => {
  const editor = await staffAccount(api, editorialAccess)
  const { question } = await questionFixture()

  const refused = await send(editor, `/${question.id}/knowledge-checks`, 'POST', {
    ...trueFalseCheck,
    format: 'single_choice',
  })

  expect(refused.status).toBe(400)

  const draft = await createCheck(editor, question.id)

  expect(await openCheckDraft(editor, draft)).toEqual(draft)

  const saved = await decodeBody(KnowledgeCheckDraftRef)(
    await saveCheck(editor, draft, 'Revised statement.'),
  )

  expect(saved).toEqual({ ...draft, version: 2 })
  await expectRefusal(
    await saveCheck(editor, draft, 'Lost statement.'),
    409,
    'knowledge_check_draft_conflict',
  )
  await expectRefusal(await discardCheck(editor, draft), 409, 'knowledge_check_draft_conflict')

  const discarded = await discardCheck(editor, saved)

  expect(await discarded.json()).toEqual({ checkRemoved: true })
  expect((await checks(editor, question.id)).data).toEqual([])
})

test('keeps the published revision while a draft is edited or discarded', async () => {
  const editor = await staffAccount(api, editorialAccess)
  const { question } = await questionFixture()
  const published = await publishNewCheck(editor, question)

  const draft = await openCheckDraft(editor, published)
  expect(draft.revisionId).not.toBe(published.revisionId)

  const saved = await decodeBody(KnowledgeCheckDraftRef)(
    await saveCheck(editor, draft, 'Unpublished statement.'),
  )

  expect(await onlyCheck(editor, question.id)).toMatchObject({
    published: { revisionId: published.revisionId, prompt: trueFalseCheck.prompt },
    draft: { prompt: 'Unpublished statement.' },
  })

  const discarded = await discardCheck(editor, saved)

  expect(await discarded.json()).toEqual({ checkRemoved: false })
  expect(await onlyCheck(editor, question.id)).toMatchObject({
    published: { revisionId: published.revisionId },
    draft: null,
  })
})

test('requires the matching permission for every step', async () => {
  const editor = await staffAccount(api, editorialAccess)
  const writer = await staffAccount(api)
  const publisher = await staffAccount(api, publisherAccess)
  const { question } = await questionFixture()

  expect(
    (await send(publisher, `/${question.id}/knowledge-checks`, 'POST', trueFalseCheck)).status,
  ).toBe(403)

  const draft = await createCheck(writer, question.id)

  expect((await publishCheck(writer, draft, question.revisionId)).status).toBe(403)
  expect((await saveCheck(publisher, draft, 'Publisher statement.')).status).toBe(403)
  expect((await discardCheck(publisher, draft)).status).toBe(403)

  await expectNoContent(await publishCheck(editor, draft, question.revisionId))

  expect((await send(publisher, `${checkPath(draft)}/draft`, 'POST')).status).toBe(403)
  expect((await withdraw(writer, draft, draft.revisionId)).status).toBe(403)
  expect((await reapprove(writer, draft, draft.revisionId, question.revisionId)).status).toBe(403)
})

test('re-approves a flagged check by copying it onto the new oral revision', async () => {
  const editor = await staffAccount(api, editorialAccess)
  const setup = await questionFixture()
  const { question } = setup
  const published = await publishNewCheck(editor, question)

  await expectRefusal(
    await reapprove(editor, published, published.revisionId, question.revisionId),
    409,
    'knowledge_check_not_reapprovable',
  )

  const oralRevisionId = await publishSubstantiveAnswer(editor, question.id)
  const flagged = await finishedOralSession(setup)

  expect((await onlyCheck(editor, question.id)).toReapprove).toBe(true)
  expect(await flagged.offeredFormats()).toEqual([])
  await expectRefusal(
    await reapprove(editor, published, published.revisionId, question.revisionId),
    409,
    'knowledge_check_basis_unavailable',
  )

  await expectNoContent(await reapprove(editor, published, published.revisionId, oralRevisionId))

  const copy = await onlyCheck(editor, question.id)

  expect(copy).toMatchObject({
    toReapprove: false,
    draft: null,
    published: { prompt: trueFalseCheck.prompt },
  })
  expect(copy.published?.revisionId).not.toBe(published.revisionId)
  expect(await (await finishedOralSession(setup)).offeredFormats()).toEqual(['true_false'])
})

test('clears the re-approval flag when an edited draft is published', async () => {
  const editor = await staffAccount(api, editorialAccess)
  const { question } = await questionFixture()
  const published = await publishNewCheck(editor, question)
  const oralRevisionId = await publishSubstantiveAnswer(editor, question.id)

  const draft = await openCheckDraft(editor, published)
  await expectNoContent(await publishCheck(editor, draft, oralRevisionId))

  expect(await onlyCheck(editor, question.id)).toMatchObject({
    toReapprove: false,
    published: { revisionId: draft.revisionId },
  })
})

test('stops offering a withdrawn check until a new revision is published', async () => {
  const editor = await staffAccount(api, editorialAccess)
  const setup = await questionFixture()
  const { question } = setup
  const published = await publishNewCheck(editor, question)
  const { offeredFormats } = await finishedOralSession(setup)

  await expectNoContent(await withdraw(editor, published, published.revisionId))

  expect(await offeredFormats()).toEqual([])
  expect((await onlyCheck(editor, question.id)).published).toMatchObject({
    withdrawalReason: 'Test-only withdrawal reason',
  })
  await expectRefusal(
    await withdraw(editor, published, published.revisionId),
    409,
    'knowledge_check_not_withdrawable',
  )

  const draft = await openCheckDraft(editor, published)
  await expectNoContent(await publishCheck(editor, draft, question.revisionId))

  expect(await offeredFormats()).toEqual(['true_false'])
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

const catalogue = (editor: TestVisitor, query: Record<string, string>) =>
  editor.jar
    .fetch(
      new URL(
        `/api/v1/admin/knowledge-checks?${new URLSearchParams(query).toString()}`,
        api.baseUrl,
      ),
    )
    .then(decodeBody(KnowledgeCheckCatalogueResponse))

test('lists knowledge checks across questions with their filters', async () => {
  const editor = await staffAccount(api, editorialAccess)
  const { fixture, categoryId, question } = await questionFixture()
  const published = await publishNewCheck(editor, question)

  const listed = async (query: Record<string, string> = {}) =>
    (await catalogue(editor, { categoryId, ...query })).data.map(check => check.checkId)

  expect((await catalogue(editor, { categoryId })).data).toMatchObject([
    {
      checkId: published.checkId,
      questionId: question.id,
      format: 'true_false',
      prompt: trueFalseCheck.prompt,
      state: 'published',
      hasDraft: false,
      toReapprove: false,
      openWorkItemCount: 0,
    },
  ])
  expect(await listed({ state: 'published', pathId: fixture.pathId })).toEqual([published.checkId])
  expect(await listed({ state: 'draft' })).toEqual([])
  expect(await listed({ reapproval: 'required' })).toEqual([])
  expect(await listed({ openWorkItems: 'with' })).toEqual([])
  expect(await listed({ search: 'no such statement' })).toEqual([])

  await publishSubstantiveAnswer(editor, question.id)
  await openCheckDraft(editor, published)

  expect(await listed({ reapproval: 'required' })).toEqual([published.checkId])
  expect(await listed({ state: 'draft', search: 'statement about' })).toEqual([published.checkId])
})
