import { UserId } from '@inzpro/domain/modules/identity/user'
import { SyllabusEditionId } from '@inzpro/domain/modules/learning-content/syllabus'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { withHttpServer } from '@inzpro/testing/http'
import { Effect } from 'effect'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { withQueryClient } from '~queries/test/query-client.js'

import { adminSyllabiKeys } from './keys.js'
import {
  getScopedPathQueryOptions,
  getSyllabusEditionQueryOptions,
  getSyllabusOptionsQueryOptions,
  listSyllabusEditionsQueryOptions,
  lookupCitationQueryOptions,
} from './queries.js'

const user = UserId.make('10000000-0000-7000-8000-000000000001')
const editionId = SyllabusEditionId.make('20000000-0000-7000-8000-000000000001')

test('options and edition pages are read for one account', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/admin/syllabi/options',
        Effect.succeed(
          HttpServerResponse.jsonUnsafe({ series: [], chambers: [], sessions: [], paths: [] }),
        ),
      ),
      HttpRouter.route(
        'GET',
        '/api/v1/admin/syllabi/editions',
        Effect.succeed(
          HttpServerResponse.jsonUnsafe({
            data: [],
            meta: { page: 1, total: 0, limit: 20, offset: 0 },
          }),
        ),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async client => {
        expect(
          (await client.query(getSyllabusOptionsQueryOptions(httpClient, user))).series,
        ).toEqual([])

        const list = listSyllabusEditionsQueryOptions(httpClient, user, { query: {} })

        expect((await client.query(list)).data).toEqual([])
        expect(
          client.getQueryCache().findAll({ queryKey: adminSyllabiKeys.editionLists(user) }),
        ).toHaveLength(1)
        expect(
          getSyllabusEditionQueryOptions(httpClient, user, { params: { editionId } }).queryKey,
        ).toEqual(adminSyllabiKeys.getSyllabusEdition(user, { params: { editionId } }))

        const scoped = { params: { pathId: QualificationPathId.make(user) } }

        expect(getScopedPathQueryOptions(httpClient, user, scoped).queryKey).toEqual(
          adminSyllabiKeys.getScopedPath(user, scoped),
        )

        const citation = { query: { citation: 'DU/2025/418' } }

        expect(lookupCitationQueryOptions(httpClient, user, citation).queryKey).toEqual(
          adminSyllabiKeys.lookupCitation(user, citation),
        )
      }),
  ))
