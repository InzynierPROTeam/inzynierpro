import { expect } from '@effect/vitest'
import { InvalidRequest } from '@inzpro/api-contracts/utils/api-error'
import { Cursor, PageLimit } from '@inzpro/domain/common/pagination'
import { QualificationKindId } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import { QualificationScopeId } from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import { SpecializationId } from '@inzpro/domain/modules/qualification-paths/specialization'
import { Effect } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { anonymousClient } from '~backend/testing/TestVisitor.js'

import * as Qualifications from '../layers.js'

const specializationId = SpecializationId.make('60000000-0000-7000-8000-000000000001')
const qualificationKindId = QualificationKindId.make('70000000-0000-7000-8000-000000000001')
const qualificationScopeId = QualificationScopeId.make('80000000-0000-7000-8000-000000000001')

integration('the qualification catalogue', shared => {
  shared.layer(onTestDatabase(Qualifications.adapters))(it => {
    it.effect('leads a visitor without an account from a specialization to a path', () =>
      Effect.gen(function* () {
        const { QualificationPaths } = yield* anonymousClient

        const specializations = yield* QualificationPaths.ListSpecializations({
          query: { limit: PageLimit.make(1) },
        })

        const kinds = yield* QualificationPaths.ListQualificationKinds({
          query: { specializationId },
        })

        const scopes = yield* QualificationPaths.ListQualificationScopes({
          query: { specializationId, qualificationKindId },
        })

        const resolved = yield* QualificationPaths.ResolveQualificationPath({
          query: { specializationId, qualificationKindId, qualificationScopeId },
        })

        const unknown = yield* QualificationPaths.ResolveQualificationPath({
          query: {
            specializationId,
            qualificationKindId,
            qualificationScopeId: QualificationScopeId.make('80000000-0000-7000-8000-000000000009'),
          },
        })

        expect(specializations.data).toMatchObject([{ id: specializationId, description: null }])
        expect(specializations.meta.hasMore).toBe(true)
        expect(kinds.data[0]?.id).toBe(qualificationKindId)
        expect(scopes.data.map(scope => scope.id)).toContain(qualificationScopeId)
        expect(resolved.path?.id).toBe('10000000-0000-7000-8000-000000000001')
        expect(unknown).toEqual({ path: null })
      }),
    )

    it.effect('refuses a cursor it did not issue', () =>
      Effect.gen(function* () {
        const { QualificationPaths } = yield* anonymousClient
        const cursor = Cursor.make('bm90LWpzb24')
        const invalidCursor = new InvalidRequest({ message: 'Invalid pagination cursor.' })

        const failures = yield* Effect.all([
          Effect.flip(QualificationPaths.ListSpecializations({ query: { cursor } })),
          Effect.flip(
            QualificationPaths.ListQualificationKinds({ query: { specializationId, cursor } }),
          ),
          Effect.flip(
            QualificationPaths.ListQualificationScopes({
              query: { specializationId, qualificationKindId, cursor },
            }),
          ),
        ])

        expect(failures).toEqual([invalidCursor, invalidCursor, invalidCursor])
      }),
    )
  })
})
