import { HttpApiBuilder } from 'effect/http-api'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import { dailyPlanHandlers } from './DailyPlanHandlers.js'
import { detailsHandlers } from './DetailsHandlers.js'
import { favoritesHandlers } from './FavoritesHandlers.js'
import { materialHandlers } from './MaterialHandlers.js'
import { notesHandlers } from './NotesHandlers.js'
import { reviewHandlers } from './ReviewHandlers.js'
import { sessionHandlers } from './SessionHandlers.js'

export const layer = HttpApiBuilder.group(ServerApi, 'Study', handlers =>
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
