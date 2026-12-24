import { Layer } from 'effect'
import * as Identity from '~backend/modules/identity/layers.js'

import * as Notifications from '../layers.js'

export const delivery = Notifications.services.pipe(
  Layer.provide(Identity.services),
  Layer.provideMerge(Identity.services),
  Layer.provideMerge(Layer.mergeAll(Notifications.adapters, Identity.adapters)),
)
