import { layer } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer } from 'effect'
import { SecureRandom } from 'effect/crypto'

import * as InMemoryNotifications from './InMemoryNotifications.js'
import { notificationPortContract } from './NotificationPortContract.js'

const newAccount = SecureRandom.SecureRandom.use(secureRandom => secureRandom.uuidV7()).pipe(
  Effect.map(id => UserId.make(id)),
)

layer(Layer.merge(InMemoryNotifications.layer, SecureRandom.layerWebCrypto))(
  'in-memory notification ports',
  it => {
    notificationPortContract(it, newAccount)
  },
)
