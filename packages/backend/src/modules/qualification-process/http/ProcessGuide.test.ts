import { GoalHistoryResponse } from '@inzpro/api-contracts/modules/preparation/responses'
import { ProcessGuideResponse } from '@inzpro/api-contracts/modules/qualification-process/responses'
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
import {
  createProcessGuideFixture,
  dolnoslaskaEngineers,
  fixtureSessionWrittenAt,
  lubelskaEngineers,
} from '~backend/testing/legacy/QualificationProcessFixtures.js'

let api: TestApi
let laterApi: TestApi

beforeAll(async () => {
  ;[api, laterApi] = await Promise.all([
    startTestApi({ now: DateTime.makeUnsafe('2027-01-20T10:00:00.000Z') }),
    startTestApi({ now: DateTime.makeUnsafe('2027-01-04T10:00:00.000Z') }),
  ])
})

afterAll(() => Promise.all([api.close(), laterApi.close()]))

const decode = Schema.decodeUnknownSync(Schema.toCodecJson(ProcessGuideResponse))
const decodeGoalHistory = Schema.decodeUnknownSync(Schema.toCodecJson(GoalHistoryResponse))

const guideRequest = (target: TestApi, learner: TestVisitor, pathId = technicalPathA) =>
  learner.jar.fetch(new URL(`/api/v1/qualification-process/paths/${pathId}/guide`, target.baseUrl))

const readGuide = async (target: TestApi, learner: TestVisitor) => {
  const response = await guideRequest(target, learner)
  expect(response.status).toBe(200)

  return decode(await response.json())
}

const onboard = async (target: TestApi, examSessionId: string) => {
  const learner = await loginForPreparation(target)

  expect(
    (
      await learningRequest(target, learner, '/onboarding', {
        ...technicalConfiguration,
        examSessionId,
      })
    ).status,
  ).toBe(200)

  return learner
}

const chooseDistrict = async (target: TestApi, learner: TestVisitor, id: string | null) =>
  expect(
    (
      await learningRequest(target, learner, `/paths/${technicalPathA}/district-chamber`, {
        districtChamberId: id,
      })
    ).status,
  ).toBe(200)

const stageByCode = (guide: ProcessGuideResponse, code: string) =>
  guide.stages.find(stage => stage.code === code)

test('the guide lists published stages in order and resolves the district date before the shared one', async () => {
  const examSessionId = await createProcessGuideFixture()
  const learner = await onboard(api, examSessionId)
  const shared = await readGuide(api, learner)

  expect(shared.examSession).toMatchObject({
    id: examSessionId,
    writtenAt: fixtureSessionWrittenAt,
  })
  expect(shared.districtChamber).toBeNull()
  expect(shared.stages.map(stage => stage.code)).toEqual([
    'practice-documents',
    'application',
    'admission-decision',
    'exam-fee',
    'written-exam',
    'oral-exam',
    'licence-decision',
    'membership',
  ])
  expect(stageByCode(shared, 'application')?.date).toEqual({
    scope: 'shared',
    startsAt: '2027-01-04T23:00:00.000Z',
    endsAt: '2027-01-14T23:00:00.000Z',
    isConfirmed: true,
    timing: 'passed',
    source: { url: 'https://example.com/shared', checkedAt: '2026-11-20T12:00:00.000Z' },
  })
  expect(stageByCode(shared, 'admission-decision')?.date).toBeNull()
  expect(stageByCode(shared, 'exam-fee')?.date).toMatchObject({
    scope: 'shared',
    endsAt: null,
    isConfirmed: false,
    timing: 'upcoming',
  })
  expect(stageByCode(shared, 'written-exam')?.date).toEqual({
    scope: 'exam-session',
    startsAt: fixtureSessionWrittenAt,
    endsAt: null,
    isConfirmed: true,
    timing: 'upcoming',
    source: null,
  })
  expect(shared.currentPosition).toBe(3)

  await chooseDistrict(api, learner, dolnoslaskaEngineers)
  const district = await readGuide(api, learner)

  expect(district.districtChamber?.id).toBe(dolnoslaskaEngineers)
  expect(stageByCode(district, 'application')?.date).toMatchObject({
    scope: 'district',
    startsAt: '2027-01-09T23:00:00.000Z',
    timing: 'ongoing',
    source: { url: 'https://example.com/district' },
  })
  expect(district.currentPosition).toBe(1)
})

test('you are here follows the injected clock', async () => {
  const examSessionId = await createProcessGuideFixture()
  const learner = await onboard(laterApi, examSessionId)
  const guide = await readGuide(laterApi, learner)

  expect(stageByCode(guide, 'application')?.date?.timing).toBe('upcoming')
  expect(guide.currentPosition).toBe(1)
  expect(guide.today).toBe('2027-01-03T23:00:00.000Z')
})

test('seeded stages carry sources and seeded dates are labelled without being extrapolated', async () => {
  const learner = await onboard(api, technicalConfiguration.examSessionId)
  const guide = await readGuide(api, learner)

  expect(guide.stages).toHaveLength(8)

  for (const stage of guide.stages) {
    expect(stage.sourceUrl).toMatch(/^https:\/\//)
    expect(stage.description.content).toMatchObject({ version: 1 })
    expect(stage.description.assets).toEqual([])
  }

  expect(guide.stages.filter(stage => stage.date !== null).map(stage => stage.code)).toEqual([
    'written-exam',
  ])

  await chooseDistrict(api, learner, lubelskaEngineers)
  const lubelska = await readGuide(api, learner)

  expect(stageByCode(lubelska, 'application')?.date).toEqual({
    scope: 'district',
    startsAt: '2026-12-31T23:00:00.000Z',
    endsAt: '2027-01-30T23:00:00.000Z',
    isConfirmed: false,
    timing: 'ongoing',
    source: {
      url: 'https://lub.piib.org.pl/uprawnienia/sesja-egzaminacyjna/',
      checkedAt: '2026-11-26T12:00:00.000Z',
    },
  })
})

test("setting a personal oral date appends a goal version and the guide shows it as the learner's date", async () => {
  const learner = await onboard(api, technicalConfiguration.examSessionId)

  const goalVersions = async () =>
    decodeGoalHistory(
      await (await learningRequest(api, learner, `/paths/${technicalPathA}/goals`)).json(),
    ).data.map(goal => goal.version)

  const [currentVersion] = await goalVersions()

  expect(stageByCode(await readGuide(api, learner), 'oral-exam')?.date).toBeNull()

  expect(
    (
      await learningRequest(api, learner, `/paths/${technicalPathA}/goal`, {
        examSessionId: technicalConfiguration.examSessionId,
        oralExamDate: '2027-05-26T22:00:00.000Z',
        expectedVersion: currentVersion,
      })
    ).status,
  ).toBe(200)

  expect(stageByCode(await readGuide(api, learner), 'oral-exam')?.date).toEqual({
    scope: 'personal',
    startsAt: '2027-05-26T22:00:00.000Z',
    endsAt: null,
    isConfirmed: true,
    timing: 'upcoming',
    source: null,
  })
  expect(await goalVersions()).toEqual([currentVersion! + 1, currentVersion])
})

test('the guide requires the owner of an active assignment', async () => {
  const learner = await onboard(api, technicalConfiguration.examSessionId)
  const stranger = await loginForPreparation(api)

  expect((await guideRequest(api, api.visitor())).status).toBe(401)
  expect((await guideRequest(api, stranger)).status).toBe(403)
  expect((await guideRequest(api, learner, technicalPathB)).status).toBe(403)
  await learningRequest(api, learner, `/paths/${technicalPathA}/archive`, {})
  expect((await guideRequest(api, learner)).status).toBe(403)
})
