import {
  GoalHistoryResponse,
  PathResponse,
} from '@inzpro/api-contracts/modules/preparation/responses'
import {
  ChecklistHistoryResponse,
  QualificationChecklist,
} from '@inzpro/api-contracts/modules/qualification-process/responses'
import { pathResetConfirmation } from '@inzpro/domain/modules/path-reset/path-reset'
import { DateTime, Schema } from 'effect'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { startTestApi, type TestApi, type TestVisitor } from '~backend/testing/legacy/ApiServer.js'
import {
  learningRequest,
  loginForPreparation,
  technicalConfiguration,
  technicalPathA,
  technicalPathB,
} from '~backend/testing/legacy/Preparation.js'
import { createProcessGuideFixture } from '~backend/testing/legacy/QualificationProcessFixtures.js'

const tickedOn = '2027-01-20T10:00:00.000Z'
const reviewedOn = '2027-02-02T10:00:00.000Z'

let api: TestApi
let laterApi: TestApi

beforeAll(async () => {
  ;[api, laterApi] = await Promise.all([
    startTestApi({ now: DateTime.makeUnsafe(tickedOn) }),
    startTestApi({ now: DateTime.makeUnsafe(reviewedOn) }),
  ])
})

afterAll(() => Promise.all([api.close(), laterApi.close()]))

const decodeChecklist = Schema.decodeUnknownSync(Schema.toCodecJson(QualificationChecklist))
const decodeHistory = Schema.decodeUnknownSync(Schema.toCodecJson(ChecklistHistoryResponse))
const decodeGoalHistory = Schema.decodeUnknownSync(Schema.toCodecJson(GoalHistoryResponse))
const decodePath = Schema.decodeUnknownSync(Schema.toCodecJson(PathResponse))

const processUrl = (target: TestApi, path: string) =>
  new URL(`/api/v1/qualification-process/paths/${technicalPathA}${path}`, target.baseUrl)

const openChecklist = async (target: TestApi, learner: TestVisitor) => {
  const response = await learner.jar.fetch(processUrl(target, '/checklist'))
  expect(response.status, await response.clone().text()).toBe(200)

  return decodeChecklist(await response.json())
}

const markRequest = (
  target: TestApi,
  learner: TestVisitor,
  method: 'PUT' | 'DELETE',
  checklistId: string,
  itemId: string,
) =>
  learner.jar.fetch(processUrl(target, `/checklists/${checklistId}/items/${itemId}/tick`), {
    method,
  })

const mark = async (
  target: TestApi,
  learner: TestVisitor,
  method: 'PUT' | 'DELETE',
  checklistId: string,
  itemId: string,
) => {
  const response = await markRequest(target, learner, method, checklistId, itemId)
  expect(response.status, await response.clone().text()).toBe(200)

  return decodeChecklist(await response.json())
}

const readHistory = async (target: TestApi, learner: TestVisitor) => {
  const response = await learner.jar.fetch(processUrl(target, '/checklists'))
  expect(response.status).toBe(200)

  return decodeHistory(await response.json())
}

const onboard = async (examSessionId = technicalConfiguration.examSessionId) => {
  const learner = await loginForPreparation(api)

  expect(
    (
      await learningRequest(api, learner, '/onboarding', {
        ...technicalConfiguration,
        examSessionId,
      })
    ).status,
  ).toBe(200)

  return learner
}

const changeSession = async (learner: TestVisitor, examSessionId: string) => {
  const [goal] = decodeGoalHistory(
    await (await learningRequest(api, learner, `/paths/${technicalPathA}/goals`)).json(),
  ).data

  expect(
    (
      await learningRequest(api, learner, `/paths/${technicalPathA}/goal`, {
        examSessionId,
        oralExamDate: null,
        expectedVersion: goal!.version,
      })
    ).status,
  ).toBe(200)
}

const entry = (checklist: QualificationChecklist, carriesOver: boolean) =>
  checklist.entries.find(item => item.carriesOver === carriesOver)!

const tickedIds = (checklist: QualificationChecklist) =>
  checklist.entries.filter(item => item.tickedAt !== null).map(item => item.id)

test('the first view creates the checklist with the chamber items and later views keep it', async () => {
  const learner = await onboard()
  const first = await openChecklist(api, learner)

  expect(first.examSession.id).toBe(technicalConfiguration.examSessionId)
  expect(first.createdAt).toBe(tickedOn)
  expect(first.entries).toHaveLength(7)
  expect(first.entries[0]).toMatchObject({ carriesOver: true, tickedAt: null })
  expect(first.entries.every(item => item.stageId !== null)).toBe(true)
  expect((await openChecklist(api, learner)).id).toBe(first.id)
  expect((await readHistory(api, learner)).data).toEqual([])
})

test('ticking and unticking record the time of each change', async () => {
  const learner = await onboard()
  const { id, entries } = await openChecklist(api, learner)
  const [item] = entries

  const ticked = await mark(api, learner, 'PUT', id, item!.id)
  expect(ticked.entries[0]?.tickedAt).toBe(tickedOn)
  expect(tickedIds(await mark(laterApi, learner, 'PUT', id, item!.id))).toEqual([item!.id])
  expect((await openChecklist(laterApi, learner)).entries[0]?.tickedAt).toBe(tickedOn)

  expect(tickedIds(await mark(laterApi, learner, 'DELETE', id, item!.id))).toEqual([])
  expect((await mark(laterApi, learner, 'PUT', id, item!.id)).entries[0]?.tickedAt).toBe(reviewedOn)
})

test('a passed deadline never ticks anything', async () => {
  const learner = await onboard(await createProcessGuideFixture())

  expect(tickedIds(await openChecklist(laterApi, learner))).toEqual([])
})

test('a session change carries over only ticked session-independent items and archives the old checklist', async () => {
  const learner = await onboard()
  const previous = await openChecklist(api, learner)
  const carried = entry(previous, true)
  const sessionBound = entry(previous, false)

  await mark(api, learner, 'PUT', previous.id, carried.id)
  await mark(api, learner, 'PUT', previous.id, sessionBound.id)

  const nextSessionId = await createProcessGuideFixture()
  await changeSession(learner, nextSessionId)

  const next = await openChecklist(laterApi, learner)

  expect(next.id).not.toBe(previous.id)
  expect(next.examSession.id).toBe(nextSessionId)
  expect(next.createdAt).toBe(reviewedOn)
  expect(next.entries.filter(item => item.tickedAt !== null)).toEqual([
    { ...carried, tickedAt: tickedOn },
  ])

  const history = await readHistory(laterApi, learner)
  expect(history.data.map(checklist => checklist.id)).toEqual([previous.id])
  expect(history.data[0]?.examSession.id).toBe(technicalConfiguration.examSessionId)
  expect(tickedIds(history.data[0]!).sort()).toEqual([carried.id, sessionBound.id].sort())

  expect((await markRequest(laterApi, learner, 'DELETE', previous.id, carried.id)).status).toBe(409)
  expect(tickedIds((await readHistory(laterApi, learner)).data[0]!)).toContain(carried.id)
})

test('an item outside the chamber checklist is not found', async () => {
  const learner = await onboard()
  const { id } = await openChecklist(api, learner)

  expect(
    (await markRequest(api, learner, 'PUT', id, '58000000-0000-7000-8000-000000000999')).status,
  ).toBe(404)
})

test('a path reset deletes the checklists', async () => {
  const learner = await onboard()
  const previous = await openChecklist(api, learner)
  await mark(api, learner, 'PUT', previous.id, entry(previous, true).id)
  await changeSession(learner, await createProcessGuideFixture())
  await openChecklist(api, learner)

  const { path } = decodePath(
    await (await learningRequest(api, learner, `/paths/${technicalPathA}`)).json(),
  )

  const reset = await learner.jar.fetch(
    new URL(`/api/v1/path-reset/paths/${technicalPathA}`, api.baseUrl),
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        confirmation: pathResetConfirmation,
        expectedVersion: path!.version,
      }),
    },
  )

  expect(reset.status, await reset.clone().text()).toBe(200)

  expect((await readHistory(api, learner)).data).toEqual([])
  const fresh = await openChecklist(api, learner)
  expect(fresh.id).not.toBe(previous.id)
  expect(tickedIds(fresh)).toEqual([])
})

test('the checklist requires the owner of an active assignment', async () => {
  const learner = await onboard()
  const stranger = await loginForPreparation(api)
  const { id, entries } = await openChecklist(api, learner)

  expect((await api.visitor().jar.fetch(processUrl(api, '/checklist'))).status).toBe(401)
  expect((await stranger.jar.fetch(processUrl(api, '/checklist'))).status).toBe(403)
  expect((await markRequest(api, stranger, 'PUT', id, entries[0]!.id)).status).toBe(403)
  expect(
    (
      await learner.jar.fetch(
        new URL(`/api/v1/qualification-process/paths/${technicalPathB}/checklists`, api.baseUrl),
      )
    ).status,
  ).toBe(403)
})
