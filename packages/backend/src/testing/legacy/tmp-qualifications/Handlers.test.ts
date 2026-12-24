import { ExamSessionsResponse } from '@inzpro/api-contracts/modules/exam-calendar/responses'
import { GoalOptionsResponse } from '@inzpro/api-contracts/modules/preparation/responses'
import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { DateTime, Effect, Schema } from 'effect'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { startTestApi, type TestApi } from '~backend/testing/legacy/ApiServer.js'
import {
  learningRequest,
  loginForPreparation,
  technicalConfiguration,
  technicalPathA,
} from '~backend/testing/legacy/Preparation.js'
import { runFixture } from '~backend/testing/legacy/RunFixture.js'
import { addExamSession, type NewExamSession } from '~backend/testing/QualificationFixtures.js'

const newSession = (session: {
  readonly generalChamberId: string
  readonly name: string
  readonly writtenAt: string
  readonly oralPlanningAt: string
  readonly selectionClosesAt: string
  readonly isConfirmed: boolean
}): NewExamSession => ({
  ...session,
  generalChamberId: GeneralChamberId.make(session.generalChamberId),
  writtenAt: DateTime.makeUnsafe(session.writtenAt),
  oralPlanningAt: DateTime.makeUnsafe(session.oralPlanningAt),
  selectionClosesAt: DateTime.makeUnsafe(session.selectionClosesAt),
})

const now = DateTime.makeUnsafe('2090-01-01T12:00:00.000Z')

const cases = [
  { name: 'before the deadline', offset: 1, available: true },
  { name: 'exactly at the deadline', offset: 0, available: false },
  { name: 'after the deadline', offset: -1, available: false },
].map(entry => ({
  ...entry,
  session: newSession({
    generalChamberId: '50000000-0000-7000-8000-000000000001',
    name: `Clock boundary: ${entry.name}`,
    writtenAt: '2090-01-01T00:00:00.000Z',
    oralPlanningAt: '2090-01-01T06:00:00.000Z',
    selectionClosesAt: DateTime.formatIso(DateTime.add(now, { milliseconds: entry.offset })),
    isConfirmed: true,
  }),
}))

const scopeSession = (name: string, writtenAt: string, oralPlanningAt: string) =>
  newSession({
    generalChamberId: '50000000-0000-7000-8000-000000000001',
    name: `Exam scope: ${name}`,
    writtenAt,
    oralPlanningAt,
    selectionClosesAt: '2090-03-01T00:00:00.000Z',
    isConfirmed: true,
  })

const writtenPassedOralToday = scopeSession(
  'written passed, oral today',
  '2089-12-31T08:00:00.000Z',
  '2090-01-01T00:00:00.000Z',
)

const bothPassed = scopeSession(
  'written and oral passed',
  '2089-12-01T08:00:00.000Z',
  '2089-12-31T08:00:00.000Z',
)

const createdIds = new Map<NewExamSession, ExamSessionId>()

const idOf = (session: NewExamSession) => createdIds.get(session)

let api: TestApi

beforeAll(async () => {
  await runFixture(
    Effect.gen(function* () {
      for (const session of [
        ...cases.map(entry => entry.session),
        writtenPassedOralToday,
        bothPassed,
      ]) {
        createdIds.set(session, yield* addExamSession(session))
      }
    }),
  )
  api = await startTestApi({ now })
})

afterAll(() => api.close())

test('public and personal session lists use the injected clock with an exclusive deadline', async () => {
  const visitor = await loginForPreparation(api)

  const publicResponse = await api
    .visitor()
    .jar.fetch(
      new URL(
        `/api/v1/exam-calendar/sessions?specializationId=${technicalConfiguration.specializationId}&accessScope=both`,
        api.baseUrl,
      ),
    )

  expect(publicResponse.status).toBe(200)

  const publicPage = Schema.decodeUnknownSync(Schema.toCodecJson(ExamSessionsResponse))(
    await publicResponse.json(),
  )

  expect(publicPage.data.map(session => session.id)).toEqual(
    cases.flatMap(entry => (entry.available ? [idOf(entry.session)] : [])),
  )

  const available = cases.find(entry => entry.available)

  if (available === undefined) {
    throw new Error('Missing open session fixture')
  }

  expect(
    (
      await learningRequest(api, visitor, '/onboarding', {
        ...technicalConfiguration,
        examSessionId: idOf(available.session),
      })
    ).status,
  ).toBe(200)

  const personalResponse = await learningRequest(
    api,
    visitor,
    `/paths/${technicalPathA}/goal-options`,
  )

  expect(personalResponse.status).toBe(200)

  const personalPage = Schema.decodeUnknownSync(Schema.toCodecJson(GoalOptionsResponse))(
    await personalResponse.json(),
  )

  expect(personalPage.data).toEqual(publicPage.data)
})

test.each(cases)('onboarding validates eligibility $name using the same clock', async entry => {
  const visitor = await loginForPreparation(api)

  const response = await learningRequest(api, visitor, '/onboarding', {
    ...technicalConfiguration,
    examSessionId: idOf(entry.session),
  })

  expect(response.status).toBe(entry.available ? 200 : 400)
})

const listedScopeSessions = async (accessScope: string) => {
  const response = await api
    .visitor()
    .jar.fetch(
      new URL(
        `/api/v1/exam-calendar/sessions?specializationId=${technicalConfiguration.specializationId}&accessScope=${accessScope}`,
        api.baseUrl,
      ),
    )

  expect(response.status).toBe(200)

  const page = Schema.decodeUnknownSync(Schema.toCodecJson(ExamSessionsResponse))(
    await response.json(),
  )

  return page.data
    .map(session => session.id)
    .filter(id => id === idOf(writtenPassedOralToday) || id === idOf(bothPassed))
}

test('a session stays selectable until the first exam of the access scope, that day included', async () => {
  expect(await listedScopeSessions('written')).toEqual([])
  expect(await listedScopeSessions('both')).toEqual([])
  expect(await listedScopeSessions('oral')).toEqual([idOf(writtenPassedOralToday)])
})

test('onboarding accepts a session only within the window of its access scope', async () => {
  const onboard = async (accessScope: string) =>
    (
      await learningRequest(api, await loginForPreparation(api), '/onboarding', {
        ...technicalConfiguration,
        accessScope,
        examSessionId: idOf(writtenPassedOralToday),
      })
    ).status

  expect(await onboard('both')).toBe(400)
  expect(await onboard('oral')).toBe(200)
})
