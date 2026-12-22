import {
  ChangedOralQuestionsResponse,
  ChangedWrittenQuestionsResponse,
} from '@inzpro/api-contracts/modules/material-updates/responses'
import {
  type MaterialUpdateNotification,
  NotificationsResponse,
} from '@inzpro/api-contracts/modules/notifications/responses'
import { CompleteOnboardingPayload } from '@inzpro/api-contracts/modules/preparation/requests'
import type { ExamAccessScope } from '@inzpro/domain/modules/preparation/exam-access'
import { DateTime, Option, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { startTestApi, type TestApi, type TestVisitor } from '~backend/testing/legacy/ApiServer.js'
import {
  collectFixtureMaterialUpdate,
  newMaterialUpdateRunId,
} from '~backend/testing/legacy/MaterialUpdatesFixtures.js'
import {
  addFixtureOralCategory,
  addFixtureOralQuestion,
  publishFixtureOralRevision,
} from '~backend/testing/legacy/OralLearningFixtures.js'
import { learningRequest, loginForPreparation } from '~backend/testing/legacy/Preparation.js'
import { createStudyFixture } from '~backend/testing/legacy/PreparationFixtures.js'
import {
  addFixtureQuestion,
  publishFixtureRevision,
  withdrawFixtureRevision,
} from '~backend/testing/legacy/WrittenLearningFixtures.js'

let api: TestApi

beforeAll(async () => {
  api = await startTestApi()
})

afterAll(() => api.close())

const materialUpdatePath = '60000000-0000-7000-8000-000000000006'

type Fixture = Awaited<ReturnType<typeof createStudyFixture>>

const onboard = async (fixture: Fixture, accessScope: ExamAccessScope) => {
  const learner = await loginForPreparation(api)

  const response = await learningRequest(
    api,
    learner,
    '/onboarding',
    Schema.encodeSync(CompleteOnboardingPayload)({ ...fixture.config, accessScope }),
  )

  expect(response.status, await response.clone().text()).toBe(200)

  return learner
}

const getJson = async (learner: TestVisitor, path: string) => {
  const response = await learner.jar.fetch(new URL(`/api/v1${path}`, api.baseUrl))

  expect(response.status, await response.clone().text()).toBe(200)

  return response.json()
}

const materialUpdateNotices = async (learner: TestVisitor, fixture: Fixture) =>
  Schema.decodeUnknownSync(Schema.toCodecJson(NotificationsResponse))(
    await getJson(learner, '/notifications?limit=100'),
  ).data.filter(
    (notification): notification is MaterialUpdateNotification =>
      notification.kind === 'material_update' &&
      notification.materialUpdate.qualificationPathId === fixture.pathId,
  )

const allPages = async (learner: TestVisitor, path: string) => {
  const items: Array<unknown> = []
  let cursor: string | undefined

  do {
    const query = new URLSearchParams({ limit: '2' })

    if (cursor !== undefined) {
      query.set('cursor', cursor)
    }

    const page = Schema.decodeUnknownSync(
      Schema.Struct({
        data: Schema.Array(Schema.Unknown),
        meta: Schema.Struct({ nextCursor: Schema.optional(Schema.NullOr(Schema.String)) }),
      }),
    )(await getJson(learner, `${path}?${query.toString()}`))

    items.push(...page.data)
    cursor = page.meta.nextCursor ?? undefined
  } while (cursor !== undefined)

  return items
}

const changedWrittenQuestions = async (learner: TestVisitor, notice: MaterialUpdateNotification) =>
  Schema.decodeUnknownSync(ChangedWrittenQuestionsResponse.fields.data)(
    await allPages(
      learner,
      `/paths/${notice.materialUpdate.qualificationPathId}/material-updates/${notice.materialUpdate.id}/written-questions`,
    ),
  )

const changedOralQuestions = async (learner: TestVisitor, notice: MaterialUpdateNotification) =>
  Schema.decodeUnknownSync(ChangedOralQuestionsResponse.fields.data)(
    await allPages(
      learner,
      `/paths/${notice.materialUpdate.qualificationPathId}/material-updates/${notice.materialUpdate.id}/oral-questions`,
    ),
  )

const tally = (changes: ReadonlyArray<{ readonly change: string }>) => ({
  updatedQuestionCount: changes.filter(({ change }) => change === 'updated').length,
  newQuestionCount: changes.filter(({ change }) => change === 'new').length,
  withdrawnQuestionCount: changes.filter(({ change }) => change === 'withdrawn').length,
})

const pathWithMaterial = async (specializationId = materialUpdatePath) => {
  const fixture = await createStudyFixture(specializationId)
  const updated = await addFixtureQuestion(fixture.pathId, fixture.documentId)
  const retouched = await addFixtureQuestion(fixture.pathId, fixture.documentId)
  const withdrawn = await addFixtureQuestion(fixture.pathId, fixture.documentId)
  const oral = await addFixtureOralQuestion(fixture.pathId, await addFixtureOralCategory(), 1)

  await collectFixtureMaterialUpdate(fixture.pathId)

  return { fixture, updated, retouched, withdrawn, oral }
}

describe('material update notices', () => {
  test('a learner gets one grouped notice of substantive, new and withdrawn questions, without cosmetic ones', async () => {
    const { fixture, updated, retouched, withdrawn, oral } = await pathWithMaterial()
    const learner = await onboard(fixture, 'both')

    await publishFixtureRevision(updated.id)
    await publishFixtureRevision(retouched.id, 'cosmetic')
    await withdrawFixtureRevision(withdrawn.revisionId)
    const added = await addFixtureQuestion(fixture.pathId, fixture.documentId)
    await publishFixtureOralRevision(oral.id)

    await collectFixtureMaterialUpdate(fixture.pathId)

    const [notice, ...others] = await materialUpdateNotices(learner, fixture)

    expect(others).toEqual([])
    expect(notice).toMatchObject({ readAt: null })

    const written = await changedWrittenQuestions(learner, notice!)
    const oralChanges = await changedOralQuestions(learner, notice!)

    expect(written).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ questionId: updated.id, change: 'updated', isWithdrawn: false }),
        expect.objectContaining({ questionId: added.id, change: 'new', isWithdrawn: false }),
        expect.objectContaining({
          questionId: withdrawn.id,
          change: 'withdrawn',
          isWithdrawn: true,
        }),
      ]),
    )
    expect(written.map(({ questionId }) => questionId)).not.toContain(retouched.id)
    expect(written[0]?.document).toEqual({ code: expect.any(String), title: expect.any(String) })
    expect(
      [...written, ...oralChanges].every(({ changedAt }) =>
        Option.isSome(DateTime.make(changedAt)),
      ),
    ).toBe(true)
    expect(oralChanges).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ questionId: oral.id, change: 'updated', isWithdrawn: false }),
      ]),
    )
    expect(notice!.materialUpdate).toMatchObject(tally([...written, ...oralChanges]))
  })

  test('a repeated run creates no duplicate notice', async () => {
    const { fixture, updated } = await pathWithMaterial()
    const learner = await onboard(fixture, 'both')
    const runId = newMaterialUpdateRunId()

    await publishFixtureRevision(updated.id)
    await collectFixtureMaterialUpdate(fixture.pathId, runId)
    await collectFixtureMaterialUpdate(fixture.pathId, runId)

    expect(await materialUpdateNotices(learner, fixture)).toHaveLength(1)
  })

  test('an archived assignment gets no notice', async () => {
    const { fixture, updated } = await pathWithMaterial()
    const learner = await onboard(fixture, 'both')

    const archived = await learningRequest(api, learner, `/paths/${fixture.pathId}/archive`, {})

    expect(archived.status, await archived.clone().text()).toBe(200)

    await publishFixtureRevision(updated.id)
    await collectFixtureMaterialUpdate(fixture.pathId)

    expect(await materialUpdateNotices(learner, fixture)).toEqual([])
  })

  test('a learner counts and reads only the changes in their exam access scope', async () => {
    const { fixture, updated } = await pathWithMaterial()
    const writtenLearner = await onboard(fixture, 'written')

    await publishFixtureRevision(updated.id)
    await collectFixtureMaterialUpdate(fixture.pathId)

    const [notice] = await materialUpdateNotices(writtenLearner, fixture)
    const written = await changedWrittenQuestions(writtenLearner, notice!)

    expect(notice!.materialUpdate).toMatchObject(tally(written))

    const oral = await writtenLearner.jar.fetch(
      new URL(
        `/api/v1/paths/${fixture.pathId}/material-updates/${notice!.materialUpdate.id}/oral-questions`,
        api.baseUrl,
      ),
    )

    expect(oral.status).toBe(403)
  })

  test("a learner gets only their own path's notices and cannot read another path's changes", async () => {
    const own = await pathWithMaterial()
    const other = await createStudyFixture('60000000-0000-7000-8000-000000000007')
    const otherQuestion = await addFixtureQuestion(other.pathId, other.documentId)
    await collectFixtureMaterialUpdate(other.pathId)
    const learner = await onboard(own.fixture, 'both')
    const otherLearner = await onboard(other, 'both')

    await publishFixtureRevision(own.updated.id)
    await publishFixtureRevision(otherQuestion.id)
    await collectFixtureMaterialUpdate(own.fixture.pathId)
    await collectFixtureMaterialUpdate(other.pathId)

    const [otherNotice] = await materialUpdateNotices(otherLearner, other)
    const otherUpdateId = otherNotice!.materialUpdate.id

    expect(await materialUpdateNotices(learner, other)).toEqual([])
    expect(await materialUpdateNotices(learner, own.fixture)).toHaveLength(1)

    const onOwnPath = await learner.jar.fetch(
      new URL(
        `/api/v1/paths/${own.fixture.pathId}/material-updates/${otherUpdateId}/written-questions`,
        api.baseUrl,
      ),
    )

    expect(onOwnPath.status).toBe(404)

    const onOtherPath = await learner.jar.fetch(
      new URL(
        `/api/v1/paths/${other.pathId}/material-updates/${otherUpdateId}/written-questions`,
        api.baseUrl,
      ),
    )

    expect(onOtherPath.status).toBe(403)
  })

  test('a material update of another path is not found', async () => {
    const { fixture } = await pathWithMaterial()
    const learner = await onboard(fixture, 'both')

    const response = await learner.jar.fetch(
      new URL(
        `/api/v1/paths/${fixture.pathId}/material-updates/${SecureRandom.uuidV7Unsafe()}/written-questions`,
        api.baseUrl,
      ),
    )

    expect(response.status).toBe(404)
    expect(await response.json()).toMatchObject({ type: 'material_update_not_found' })
  })
})
