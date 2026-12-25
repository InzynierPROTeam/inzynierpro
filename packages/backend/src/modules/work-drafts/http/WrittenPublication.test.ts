import { ChangedWrittenQuestionsResponse } from '@inzpro/api-contracts/modules/material-updates/responses'
import { NotificationsResponse } from '@inzpro/api-contracts/modules/notifications/responses'
import { WrittenDraftRef } from '@inzpro/api-contracts/modules/written-content/responses'
import {
  ReviewPreview,
  SessionPreview,
  SessionQuestion,
} from '@inzpro/api-contracts/modules/written-study/responses'
import { contentPublishPermission } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { Schema } from 'effect'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { startTestApi, type TestApi, type TestVisitor } from '~backend/testing/legacy/ApiServer.js'
import { collectFixtureMaterialUpdate } from '~backend/testing/legacy/MaterialUpdatesFixtures.js'
import {
  createMaterialUpdateFixture,
  type createStudyFixture,
} from '~backend/testing/legacy/PreparationFixtures.js'
import { addFixtureQuestion } from '~backend/testing/legacy/WrittenLearningFixtures.js'
import {
  decodeBody,
  documentOnTwoPaths,
  draftContent,
  editorialAccess,
  expectRefusal,
  learnerOnFirstQuestion,
  onboardedLearner,
  staffAccount,
  writtenQuestionsClient,
} from '~backend/testing/legacy/WrittenQuestionEditing.js'

let api: TestApi
let client: ReturnType<typeof writtenQuestionsClient>

beforeAll(async () => {
  api = await startTestApi()
  client = writtenQuestionsClient(api)
})

afterAll(() => api.close())

const editor = () => staffAccount(api, editorialAccess)

type Editor = Awaited<ReturnType<typeof editor>>

type Draft = { questionId: string; revisionId: string; version: number }

const verified = async (visitor: Editor, draft: Draft) => {
  const response = await client.verify(visitor, draft, {
    version: draft.version,
    verification: { kind: 'expert', reasoning: 'Sprawdzone.' },
  })

  expect(response.status, await response.clone().text()).toBe(204)

  return draft
}

const revisedDraft = async (visitor: Editor, questionId: string, body: string) => {
  const opened = await decodeBody(WrittenDraftRef)(await client.openDraft(visitor, questionId))

  return verified(
    visitor,
    await decodeBody(WrittenDraftRef)(
      await client.save(visitor, opened, { version: opened.version, ...draftContent(body) }),
    ),
  )
}

const answeredQuestion = async () => {
  const visitor = await editor()
  const fixture = await createMaterialUpdateFixture('writtenPublication')
  const question = await addFixtureQuestion(fixture.pathId, fixture.documentId)
  await collectFixtureMaterialUpdate(fixture.pathId)

  const learner = await learnerOnFirstQuestion(api, fixture)
  const [correct] = question.answers

  await learner.answer(correct?.id ?? '')

  const study = await readLearnerProgress(fixture, learner.visitor)

  return { visitor, fixture, question, learner, ...study }
}

const readLearnerProgress = async (
  fixture: Awaited<ReturnType<typeof createStudyFixture>>,
  learner: TestVisitor,
) => {
  const read = async (path: string) => {
    const response = await learner.jar.fetch(
      new URL(`/api/v1/study/paths/${fixture.pathId}${path}`, api.baseUrl),
    )

    expect(response.status, await response.clone().text()).toBe(200)

    return response
  }

  const coveredCount = async () =>
    (await decodeBody(SessionPreview)(await read(`/preview?documentId=${fixture.documentId}`)))
      .document.completedQuestionCount

  const nextReview = async () => {
    const preview = await decodeBody(ReviewPreview)(
      await read(`/review-preview?documentId=${fixture.documentId}`),
    )

    return { due: preview.dueQuestionCount, nextDueAt: preview.nextDueAt }
  }

  return { coveredCount, nextReview }
}

const materialChanges = async (learner: TestVisitor, pathId: string, questionId: string) => {
  const read = async (path: string) => {
    const response = await learner.jar.fetch(new URL(`/api/v1${path}`, api.baseUrl))

    expect(response.status, await response.clone().text()).toBe(200)

    return response.json()
  }

  const notifications = Schema.decodeUnknownSync(Schema.toCodecJson(NotificationsResponse))(
    await read('/notifications?limit=100'),
  )

  const changes = await Promise.all(
    notifications.data.map(async notification => {
      if (
        notification.kind !== 'material_update' ||
        notification.materialUpdate.qualificationPathId !== pathId
      ) {
        return []
      }

      const page = Schema.decodeUnknownSync(Schema.toCodecJson(ChangedWrittenQuestionsResponse))(
        await read(
          `/paths/${pathId}/material-updates/${notification.materialUpdate.id}/written-questions?limit=100`,
        ),
      )

      return page.data.filter(change => change.questionId === questionId)
    }),
  )

  return changes.flat().map(change => change.change)
}

const sessionPool = async (fixture: Awaited<ReturnType<typeof createStudyFixture>>) => {
  const learner = await onboardedLearner(api, fixture)

  const preview = await decodeBody(Schema.NullOr(SessionPreview))(
    await learner.request(`/preview?documentId=${fixture.documentId}`),
  )

  return preview?.availableQuestionCount ?? 0
}

describe('written question publication', () => {
  test('needs a verified draft', async () => {
    const visitor = await editor()

    const draft = await client.created(visitor, {
      ...(await documentOnTwoPaths()),
      ...draftContent(),
    })

    await expectRefusal(
      await client.publish(visitor, draft, { version: 1, changeKind: null }),
      409,
      'written_draft_not_verified',
    )
  })

  test('publishes a new question as its first revision, without a chosen change kind', async () => {
    const visitor = await editor()
    const fixture = await createMaterialUpdateFixture('writtenPublication')

    const draft = await verified(
      visitor,
      await client.created(visitor, {
        documentId: fixture.documentId,
        pathIds: [fixture.pathId],
        ...draftContent(),
      }),
    )

    await expectRefusal(
      await client.publish(visitor, draft, { version: 1, changeKind: 'substantive' }),
      422,
      'change_kind_mismatch',
    )
    expect(await sessionPool(fixture)).toBe(0)

    const response = await client.publish(visitor, draft, { version: 1, changeKind: null })

    expect(response.status, await response.clone().text()).toBe(200)
    expect(await response.json()).toEqual({ workItemId: null })
    expect(await client.revision(visitor, draft.questionId, draft.revisionId)).toMatchObject({
      changeKind: 'initial',
      isCurrent: true,
      publishedAt: expect.any(String),
    })
    expect(await sessionPool(fixture)).toBe(1)
  })

  test('a published question needs a change kind', async () => {
    const visitor = await editor()
    const fixture = await createMaterialUpdateFixture('writtenPublication')
    const question = await addFixtureQuestion(fixture.pathId, fixture.documentId)
    const draft = await revisedDraft(visitor, question.id, 'Poprawione pytanie')

    await expectRefusal(
      await client.publish(visitor, draft, { version: draft.version, changeKind: null }),
      422,
      'change_kind_mismatch',
    )
  })

  test('a substantive change restarts coverage and reviews, notifies, and keeps running sessions', async () => {
    const { visitor, fixture, question, learner, coveredCount, nextReview } =
      await answeredQuestion()

    expect(await coveredCount()).toBe(1)
    expect((await nextReview()).nextDueAt).not.toBeNull()

    const draft = await revisedDraft(visitor, question.id, 'Poprawione pytanie')

    const response = await client.publish(visitor, draft, {
      version: draft.version,
      changeKind: 'substantive',
    })

    expect(response.status, await response.clone().text()).toBe(200)
    expect(await response.json()).toEqual({ workItemId: null })
    await collectFixtureMaterialUpdate(fixture.pathId)

    expect(await coveredCount()).toBe(0)
    expect(await nextReview()).toEqual({ due: 0, nextDueAt: null })
    expect(await materialChanges(learner.visitor, fixture.pathId, question.id)).toEqual(['updated'])
    expect((await decodeBody(SessionQuestion)(await learner.reload())).questionRevisionId).toBe(
      question.revisionId,
    )
  })

  test('a cosmetic change keeps coverage and reviews without a notice', async () => {
    const { visitor, fixture, question, learner, coveredCount, nextReview } =
      await answeredQuestion()

    const scheduled = await nextReview()
    const draft = await revisedDraft(visitor, question.id, 'Poprawiona literówka')

    const response = await client.publish(visitor, draft, {
      version: draft.version,
      changeKind: 'cosmetic',
    })

    expect(response.status, await response.clone().text()).toBe(200)
    expect(await response.json()).toEqual({ workItemId: null })
    await collectFixtureMaterialUpdate(fixture.pathId)

    expect(await coveredCount()).toBe(1)
    expect(await nextReview()).toEqual(scheduled)
    expect(await materialChanges(learner.visitor, fixture.pathId, question.id)).toEqual([])
  })
})

describe('written question withdrawal', () => {
  test('takes the question out of new sessions at once and notifies', async () => {
    const { visitor, fixture, question, learner } = await answeredQuestion()
    const target = { questionId: question.id, revisionId: question.revisionId }

    await expectRefusal(
      await client.withdraw(visitor, target, { reason: '  ' }),
      400,
      'invalid_request',
    )

    const response = await client.withdraw(visitor, target, { reason: 'Błędny klucz.' })

    expect(response.status, await response.clone().text()).toBe(204)
    expect(await sessionPool(fixture)).toBe(0)
    expect(await client.revision(visitor, question.id, question.revisionId)).toMatchObject({
      withdrawalReason: 'Błędny klucz.',
      withdrawnAt: expect.any(String),
    })

    await collectFixtureMaterialUpdate(fixture.pathId)

    expect(await materialChanges(learner.visitor, fixture.pathId, question.id)).toEqual([
      'withdrawn',
    ])

    await expectRefusal(
      await client.withdraw(visitor, target, { reason: 'Ponownie.' }),
      409,
      'written_revision_not_withdrawable',
    )
  })

  test('refuses a draft', async () => {
    const visitor = await editor()

    const draft = await client.created(visitor, {
      ...(await documentOnTwoPaths()),
      ...draftContent(),
    })

    await expectRefusal(
      await client.withdraw(visitor, draft, { reason: 'Błąd.' }),
      409,
      'written_revision_not_withdrawable',
    )
  })

  test('publication and withdrawal need the content:publish permission', async () => {
    const visitor = await editor()
    const plainEditor = await staffAccount(api)

    const publisher = await staffAccount(api, {
      role: staffRole,
      permissions: [contentPublishPermission],
    })

    const draft = await verified(
      visitor,
      await client.created(visitor, { ...(await documentOnTwoPaths()), ...draftContent() }),
    )

    const publication = { version: 1, changeKind: null }

    await expectRefusal(
      await client.publish(plainEditor, draft, publication),
      403,
      'staff_permission_required',
    )
    expect((await client.publish(publisher, draft, publication)).status).toBe(200)

    await expectRefusal(
      await client.withdraw(plainEditor, draft, { reason: 'Błąd.' }),
      403,
      'staff_permission_required',
    )
    expect((await client.withdraw(publisher, draft, { reason: 'Błąd.' })).status).toBe(204)
  })
})

test('publishing a linked draft records its revision and leaves the issue open for a reply', async () => {
  const { learner, question } = await answeredQuestion()
  expect((await learner.report()).status).toBe(200)

  const visitor = await staffAccount(api, {
    role: staffRole,
    permissions: [...editorialAccess.permissions, 'work_items:handle'],
  })

  const [item] = (await client.workItems(visitor, question.id)).data
  const draft = await revisedDraft(visitor, question.id, 'Corrected question')

  const fix = (actor: TestVisitor) =>
    actor.jar.fetch(
      new URL(
        `/api/v1/admin/written-questions/${question.id}/draft?workItemId=${item!.id}`,
        api.baseUrl,
      ),
      { method: 'POST' },
    )

  expect((await fix(await editor())).status).toBe(403)
  expect(await decodeBody(WrittenDraftRef)(await fix(visitor))).toEqual(draft)

  const published = await client.publish(visitor, draft, {
    version: draft.version,
    changeKind: 'substantive',
  })

  expect(await published.json()).toEqual({ workItemId: item!.id })

  const details = await visitor.jar.fetch(
    new URL(`/api/v1/admin/work-items/${item!.id}`, api.baseUrl),
  )

  expect(await details.json()).toMatchObject({
    status: 'open',
    resolvingRevisionId: draft.revisionId,
  })
})
