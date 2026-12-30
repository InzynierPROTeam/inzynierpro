import { UserId } from '@inzpro/domain/modules/identity/user'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { withHttpServer } from '@inzpro/testing/http'
import { dehydrate, hydrate } from '@tanstack/react-query'
import { Schema } from 'effect'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { qualificationProcessKeys } from '~queries/modules/qualification-process/keys.js'
import {
  checklistHistoryInfiniteQueryOptions,
  checklistQueryOptions,
  processGuideQueryOptions,
} from '~queries/modules/qualification-process/queries.js'
import { withQueryClient } from '~queries/test/query-client.js'

const pathId = QualificationPathId.make('10000000-0000-7000-8000-000000000001')
const otherPathId = QualificationPathId.make('10000000-0000-7000-8000-000000000002')
const userId = UserId.make('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6a')
const otherUserId = UserId.make('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6b')

const response = {
  examSession: {
    id: '90000000-0000-7000-8000-000000000001',
    name: 'Sesja Wiosenna',
    writtenAt: '2027-05-20T22:00:00.000Z',
    isConfirmed: true,
  },
  districtChamber: null,
  today: '2026-11-25T23:00:00.000Z',
  currentPosition: 1,
  stages: [
    {
      id: '56000000-0000-7000-8000-000000000102',
      code: 'application',
      name: 'Wniosek do okręgowej komisji kwalifikacyjnej',
      phase: 'formalities',
      description: {
        content: { version: 1, doc: { type: 'doc', content: [{ type: 'paragraph' }] } },
        assets: [],
      },
      sourceUrl: 'https://lub.piib.org.pl/uprawnienia/sesja-egzaminacyjna/',
      checkedAt: '2026-11-26T12:00:00.000Z',
      date: {
        scope: 'district',
        startsAt: '2026-12-31T23:00:00.000Z',
        endsAt: '2027-01-30T23:00:00.000Z',
        isConfirmed: false,
        isChanged: false,
        timing: 'upcoming',
        source: {
          url: 'https://lub.piib.org.pl/uprawnienia/sesja-egzaminacyjna/',
          checkedAt: '2026-11-26T12:00:00.000Z',
        },
      },
    },
  ],
}

test('guide queries isolate accounts and paths and keep dates and null sources in the cache', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/qualification-process/paths/:qualificationPathId/guide',
        HttpServerResponse.jsonUnsafe(response),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async client => {
        const options = processGuideQueryOptions(httpClient, userId, {
          params: { qualificationPathId: pathId },
        })

        const otherAccount = processGuideQueryOptions(httpClient, otherUserId, {
          params: { qualificationPathId: pathId },
        })

        const otherPath = processGuideQueryOptions(httpClient, userId, {
          params: { qualificationPathId: otherPathId },
        })

        expect(await client.query(options)).toEqual(response)
        await client.query(otherAccount)
        await client.query(otherPath)
        await client.invalidateQueries({ queryKey: qualificationProcessKeys.path(userId, pathId) })
        expect(client.getQueryState(options.queryKey)?.isInvalidated).toBe(true)
        expect(client.getQueryState(otherAccount.queryKey)?.isInvalidated).toBe(false)
        expect(client.getQueryState(otherPath.queryKey)?.isInvalidated).toBe(false)

        const snapshot = Schema.decodeSync(Schema.fromJsonString(Schema.JsonObject))(
          JSON.stringify(dehydrate(client)),
        )

        await withQueryClient(async browser => {
          hydrate(browser, snapshot)
          expect(browser.getQueryData(options.queryKey)).toEqual(response)
        })
      }),
  ))

const checklist = {
  id: '58000000-0000-7000-8000-000000000001',
  examSession: response.examSession,
  createdAt: '2026-11-25T10:00:00.000Z',
  entries: [
    {
      id: '58000000-0000-7000-8000-000000000101',
      text: 'Zarejestruj się w Portalu PIIB',
      stageId: null,
      carriesOver: true,
      tickedAt: '2026-11-25T10:00:00.000Z',
    },
  ],
}

test('checklist and its history share the path checklists group, which a guide refresh also covers', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/qualification-process/paths/:qualificationPathId/checklist',
        HttpServerResponse.jsonUnsafe(checklist),
      ),
      HttpRouter.route(
        'GET',
        '/api/v1/qualification-process/paths/:qualificationPathId/checklists',
        HttpServerResponse.jsonUnsafe({ data: [checklist], meta: { hasMore: false } }),
      ),
      HttpRouter.route(
        'GET',
        '/api/v1/qualification-process/paths/:qualificationPathId/guide',
        HttpServerResponse.jsonUnsafe(response),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async client => {
        const params = { qualificationPathId: pathId }
        const current = checklistQueryOptions(httpClient, userId, { params })

        const history = checklistHistoryInfiniteQueryOptions(httpClient, userId, {
          params,
          query: {},
        })

        const guide = processGuideQueryOptions(httpClient, userId, { params })

        expect(await client.query(current)).toEqual(checklist)
        expect(await client.infiniteQuery(history)).toMatchObject({
          pages: [{ data: [checklist] }],
        })
        await client.query(guide)

        await client.invalidateQueries({
          queryKey: qualificationProcessKeys.checklists(userId, pathId),
        })
        expect(client.getQueryState(current.queryKey)?.isInvalidated).toBe(true)
        expect(client.getQueryState(history.queryKey)?.isInvalidated).toBe(true)
        expect(client.getQueryState(guide.queryKey)?.isInvalidated).toBe(false)

        await client.refetchQueries()
        await client.invalidateQueries({ queryKey: qualificationProcessKeys.path(userId, pathId) })
        expect(client.getQueryState(current.queryKey)?.isInvalidated).toBe(true)
      }),
  ))
