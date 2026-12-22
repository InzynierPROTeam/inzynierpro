import { Api } from '@inzpro/api-contracts/api'
import { HttpApiBuilder } from 'effect/http-api'

import { dailyPlanHandlers } from './DailyPlanHandlers.js'
import { detailsHandlers } from './DetailsHandlers.js'
import { favoritesHandlers } from './FavoritesHandlers.js'
import { materialHandlers } from './MaterialHandlers.js'
import { notesHandlers } from './NotesHandlers.js'
import { reviewHandlers } from './ReviewHandlers.js'
import { sessionHandlers } from './SessionHandlers.js'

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
