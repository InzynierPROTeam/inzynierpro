import { describe, expect, it } from '@effect/vitest'
import { ConnectedApp } from '@inzpro/api-contracts/modules/connected-apps/responses'
import { OauthClientKey } from '@inzpro/domain/modules/identity/connected-app'
import { DateTime, Option, Schema } from 'effect'

import * as ConnectedAppResponseMapper from './ConnectedAppResponseMapper.js'

describe('ConnectedAppResponseMapper', () => {
  it.each([
    { name: Option.some('Claude'), shown: 'Claude' },
    { name: Option.none<string>(), shown: null },
  ])('shows the name $shown', ({ name, shown }) => {
    const response = ConnectedAppResponseMapper.toResponse({
      clientId: OauthClientKey.make('client'),
      name,
      connectedAt: DateTime.makeUnsafe('2026-01-01T10:00:00Z'),
    })

    expect(Schema.decodeSync(ConnectedApp)(response)).toEqual({
      clientId: 'client',
      name: shown,
      connectedAt: '2026-01-01T10:00:00.000Z',
    })
  })
})
