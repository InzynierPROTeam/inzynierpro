import { describe, expect, it } from '@effect/vitest'
import { Uuid } from '@inzpro/domain/common/id'
import { Option } from 'effect'

import * as AdminContactsRequestMapper from './AdminContactsRequestMapper.js'

const ownerId = Uuid.make('50000000-0000-7000-8000-000000000001')

describe('contact requests', () => {
  it.each(['general', 'district'] as const)('names a %s chamber as the owner', ownerKind => {
    expect(AdminContactsRequestMapper.chamberOwner({ ownerKind, ownerId })).toEqual({
      kind: ownerKind,
      id: ownerId,
    })
  })

  it('reads an absent label as none', () => {
    expect(
      AdminContactsRequestMapper.websiteEntry({
        url: 'https://example.org',
        label: null,
        kind: 'website',
        sortOrder: 1,
        published: false,
        sourceUrl: 'https://example.org',
      }).label,
    ).toEqual(Option.none())
  })
})
