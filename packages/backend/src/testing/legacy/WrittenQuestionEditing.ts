import { QuestionWorkItemsResponse } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import { CurrentSessionResponse } from '@inzpro/api-contracts/modules/identity/responses'
import type {
  PublishDraftPayload,
  VerifyDraftPayload,
  WithdrawRevisionPayload,
} from '@inzpro/api-contracts/modules/learning-content/requests'
import { CompleteOnboardingPayload } from '@inzpro/api-contracts/modules/preparation/requests'
import type {
  CreateWrittenQuestionPayload,
  SaveWrittenDraftPayload,
} from '@inzpro/api-contracts/modules/written-content/requests'
import {
  WrittenPathChangesResponse,
  WrittenQuestionCatalogueResponse,
  WrittenQuestionDetails,
  WrittenRevision,
  WrittenRevisionsResponse,
} from '@inzpro/api-contracts/modules/written-content/responses'
import { WrittenDraftRef } from '@inzpro/api-contracts/modules/written-content/responses'
import {
  SessionQuestion,
  StudySession,
} from '@inzpro/api-contracts/modules/written-study/responses'
import {
  contentEditPermission,
  contentPublishPermission,
  contentVerifyPermission,
  type UserAccess,
  teamManagePermission,
} from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { writtenQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { Effect, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { expect } from 'vitest'
import { attachPathDocument } from '~backend/modules/learning-content/application/AttachPathDocumentCommand.js'
import { LearningContentRepository } from '~backend/modules/learning-content/application/LearningContentRepository.js'

import type { TestApi, TestVisitor } from './ApiServer.js'
import { fixtureReferenceDocument } from './ContentFixtures.js'
import { learningRequest, loginForPreparation } from './Preparation.js'
import { createStudyFixture } from './PreparationFixtures.js'
import { runFixture } from './RunFixture.js'
import { setFixtureStaffAccess } from './StaffFixtures.js'

type StudyFixture = Awaited<ReturnType<typeof createStudyFixture>>

export const editorAccess = {
  role: staffRole,
  permissions: [contentEditPermission],
} satisfies UserAccess

export const editorialAccess = {
  role: staffRole,
  permissions: [contentEditPermission, contentVerifyPermission, contentPublishPermission],
} satisfies UserAccess

export const staffAccount = async (
  api: TestApi,
  access: UserAccess = editorAccess,
  name = 'Anna Nowak',
) => {
  const visitor = api.visitor()
  const email = `editor-${SecureRandom.uuidV7Unsafe()}@example.com`

  await visitor.sendCode(email)
  await visitor.signIn(email, api.lastCodeFor(email), name)

  const { user } = Schema.decodeUnknownSync(CurrentSessionResponse)(
    await (await visitor.session()).json(),
  )

  await setFixtureStaffAccess(user.id, access)

  return { ...visitor, userId: user.id }
}

export const documentOnTwoPaths = async () => {
  const first = await createStudyFixture('60000000-0000-7000-8000-000000000003')
  const second = await createStudyFixture('60000000-0000-7000-8000-000000000006')
  const documentId = ReferenceDocumentId.make(SecureRandom.uuidV7Unsafe())

  await runFixture(
    Effect.gen(function* () {
      const learningContentRepository = yield* LearningContentRepository

      yield* learningContentRepository.createDocument(
        fixtureReferenceDocument(documentId, `Test-only source ${documentId}`),
      )
      yield* attachPathDocument(first.pathId, documentId)
      yield* attachPathDocument(second.pathId, documentId)
    }),
  )

  const pathIds: ReadonlyArray<QualificationPathId> = [first.pathId, second.pathId]

  return { documentId, pathIds }
}

export const draftContent = (body = `Test-only question ${SecureRandom.uuidV7Unsafe()}`) => ({
  body,
  answers: [
    { text: '4 m', isCorrect: true },
    { text: '3 m', isCorrect: false },
    { text: '5 m', isCorrect: false },
  ],
  explanation: paragraphs('Test-only explanation'),
  references: [],
})

export const decodeBody =
  <T, E>(schema: Schema.Codec<T, E>) =>
  async (response: Response) => {
    expect(response.status, await response.clone().text()).toBe(200)

    return Schema.decodeUnknownSync(Schema.toCodecJson(schema))(await response.json())
  }

export const expectRefusal = async (response: Response, status: number, type: string) => {
  expect(response.status, await response.clone().text()).toBe(status)
  expect(await response.json()).toMatchObject({ type })
}

export const activityOf = async (api: TestApi, actorId: string) => {
  const reader = await staffAccount(api, {
    role: staffRole,
    permissions: [teamManagePermission],
  })

  const response = await reader.jar.fetch(
    new URL(`/api/v1/admin/activity?actorId=${actorId}`, api.baseUrl),
  )

  expect(response.status, await response.clone().text()).toBe(200)

  return response.text()
}

export const writtenQuestionsClient = (api: TestApi) => {
  const send = (visitor: TestVisitor, path: string, method = 'GET', body?: string) =>
    visitor.jar.fetch(new URL(`/api/v1/admin/${path}`, api.baseUrl), {
      method,
      headers: { 'content-type': 'application/json' },
      body: body ?? null,
    })

  const create = (visitor: TestVisitor, payload: typeof CreateWrittenQuestionPayload.Encoded) =>
    send(visitor, 'written-questions', 'POST', JSON.stringify(payload))

  const openDraft = (visitor: TestVisitor, questionId: string) =>
    send(visitor, `written-questions/${questionId}/draft`, 'POST')

  const save = (
    visitor: TestVisitor,
    { questionId, revisionId }: { questionId: string; revisionId: string },
    payload: typeof SaveWrittenDraftPayload.Encoded,
  ) =>
    send(
      visitor,
      `written-questions/${questionId}/drafts/${revisionId}`,
      'PUT',
      JSON.stringify(payload),
    )

  const discard = (
    visitor: TestVisitor,
    draft: { questionId: string; revisionId: string; version: number },
  ) =>
    send(
      visitor,
      `written-questions/${draft.questionId}/drafts/${draft.revisionId}?version=${draft.version}`,
      'DELETE',
    )

  const verify = (
    visitor: TestVisitor,
    { questionId, revisionId }: { questionId: string; revisionId: string },
    payload: typeof VerifyDraftPayload.Encoded,
  ) =>
    send(
      visitor,
      `written-questions/${questionId}/drafts/${revisionId}/verification`,
      'PUT',
      JSON.stringify(payload),
    )

  const publish = (
    visitor: TestVisitor,
    { questionId, revisionId }: { questionId: string; revisionId: string },
    payload: typeof PublishDraftPayload.Encoded,
  ) =>
    send(
      visitor,
      `written-questions/${questionId}/drafts/${revisionId}/publication`,
      'POST',
      JSON.stringify(payload),
    )

  const withdraw = (
    visitor: TestVisitor,
    { questionId, revisionId }: { questionId: string; revisionId: string },
    payload: typeof WithdrawRevisionPayload.Encoded,
  ) =>
    send(
      visitor,
      `written-questions/${questionId}/revisions/${revisionId}/withdrawal`,
      'POST',
      JSON.stringify(payload),
    )

  const setPaths = (visitor: TestVisitor, questionId: string, pathIds: ReadonlyArray<string>) =>
    send(visitor, `written-questions/${questionId}/paths`, 'PUT', JSON.stringify({ pathIds }))

  const created = async (
    visitor: TestVisitor,
    payload: typeof CreateWrittenQuestionPayload.Encoded,
  ) => decodeBody(WrittenDraftRef)(await create(visitor, payload))

  const details = async (visitor: TestVisitor, questionId: string) =>
    decodeBody(WrittenQuestionDetails)(await send(visitor, `written-questions/${questionId}`))

  const revisions = async (visitor: TestVisitor, questionId: string) =>
    decodeBody(WrittenRevisionsResponse)(
      await send(visitor, `written-questions/${questionId}/revisions`),
    )

  const revision = async (visitor: TestVisitor, questionId: string, revisionId: string) =>
    decodeBody(WrittenRevision)(
      await send(visitor, `written-questions/${questionId}/revisions/${revisionId}`),
    )

  const pathChanges = async (visitor: TestVisitor, questionId: string) =>
    decodeBody(WrittenPathChangesResponse)(
      await send(visitor, `written-questions/${questionId}/path-changes?limit=50`),
    )

  const workItems = async (visitor: TestVisitor, questionId: string) =>
    decodeBody(QuestionWorkItemsResponse)(
      await send(visitor, `written-questions/${questionId}/work-items`),
    )

  const catalogue = async (visitor: TestVisitor, query: Record<string, string>) =>
    decodeBody(WrittenQuestionCatalogueResponse)(
      await send(visitor, `written-questions?${new URLSearchParams(query).toString()}`),
    )

  return {
    send,
    create,
    created,
    openDraft,
    save,
    discard,
    verify,
    publish,
    withdraw,
    setPaths,
    details,
    revisions,
    revision,
    pathChanges,
    workItems,
    catalogue,
  }
}

export const onboardedLearner = async (api: TestApi, fixture: StudyFixture) => {
  const learner = await loginForPreparation(api)

  await learningRequest(
    api,
    learner,
    '/onboarding',
    Schema.encodeSync(CompleteOnboardingPayload)(fixture.config),
  )

  return {
    visitor: learner,
    request: <Body>(path: string, body?: Body) =>
      learningRequest(api, learner, `/paths/${fixture.pathId}${path}`, body),
  }
}

export const learnerOnFirstQuestion = async (api: TestApi, fixture: StudyFixture) => {
  const { visitor, request } = await onboardedLearner(api, fixture)

  const session = await decodeBody(StudySession)(
    await request('/sessions', {
      documentId: fixture.documentId,
      questionCount: 1,
      questionSelection: 'uncovered',
    }),
  )

  const reload = () => request(`/sessions/${session.id}/questions/1`)
  const question = await decodeBody(SessionQuestion)(await reload())

  const answer = (answerId: string) =>
    request(`/sessions/${session.id}/questions/1/answer`, {
      questionRevisionId: question.questionRevisionId,
      answerId,
    })

  const report = () =>
    visitor.jar.fetch(
      new URL(`/api/v1/submissions/paths/${fixture.pathId}/question-reports`, api.baseUrl),
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          target: { kind: writtenQuestionRevision, revisionId: question.questionRevisionId },
          kind: 'wrong_answer',
          comment: null,
          location: 'written_session',
          locationId: session.id,
          clientVersion: 'web-test',
        }),
      },
    )

  return { visitor, question, answer, reload, report }
}
