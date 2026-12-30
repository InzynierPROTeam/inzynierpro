import { expect } from '@effect/vitest'
import { PageLimit, PageNumber } from '@inzpro/domain/common/pagination'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { Effect } from 'effect'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'
import { staffVisitor } from '~backend/testing/StaffVisitors.js'

integration('private question candidates', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('restricts evidence, filters by batch and retains decisions', () =>
      Effect.gen(function* () {
        const { client } = yield* staffVisitor({
          role: staffRole,
          permissions: [contentEditPermission],
        })

        const outsider = yield* staffVisitor({ role: staffRole, permissions: [] })
        const api = client.Candidates

        const saved = yield* api.AddCandidate({
          payload: { kind: 'oral', question: '**Przykład**' },
        })

        const params = { id: saved.id }
        expect((yield* Effect.flip(outsider.client.Candidates.GetCandidate({ params })))._tag).toBe(
          'StaffPermissionRequired',
        )
        yield* api.DecideCandidate({
          params,
          payload: { status: 'needs_review', note: 'Sprawdzić podstawę' },
        })
        expect(
          (yield* api.ListCandidates({ query: { batchId: saved.batchId, status: 'new' } })).data,
        ).toEqual([])
        yield* api.DecideCandidate({ params, payload: { status: 'rejected', reason: 'outdated' } })
        yield* api.DecideCandidate({ params, payload: { status: 'new' } })
        const detail = yield* api.GetCandidate({ params })
        const history = yield* api.ListCandidateHistory({ params, query: {} })
        expect(history.data.map(event => event.status)).toEqual([
          'new',
          'needs_review',
          'rejected',
          'new',
        ])
        expect(history.data[2]?.reason).toBe('outdated')

        const page = yield* api.ListCandidateHistory({
          params,
          query: { page: PageNumber.make(2), limit: PageLimit.make(2) },
        })

        expect(page.meta.total).toBe(4)
        expect(page.data).toEqual(history.data.slice(2))
        expect(detail?.question).toBe('**Przykład**')
      }),
    )
  })
})
