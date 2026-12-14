import { Api } from '@inzpro/api-contracts/api'
import { HttpApiBuilder } from 'effect/http-api'

import { dailyPlanHandlers } from './daily-plan.handlers.js'
import { detailsHandlers } from './details.handlers.js'
import { favoritesHandlers } from './favorites.handlers.js'
import { materialHandlers } from './material.handlers.js'
import { notesHandlers } from './notes.handlers.js'
import { reviewHandlers } from './review.handlers.js'
import { sessionHandlers } from './session.handlers.js'

export const layer = HttpApiBuilder.group(Api, 'Study', handlers =>
  handlers.handleAll({
    ...materialHandlers,
    ...sessionHandlers,
    ...reviewHandlers,
    ...dailyPlanHandlers,
    ...favoritesHandlers,
    ...notesHandlers,
    ...detailsHandlers,
  }),
)
