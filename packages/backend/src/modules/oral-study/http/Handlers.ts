import { HttpApiBuilder } from 'effect/http-api'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import { dailyPlanHandlers } from './DailyPlanHandlers.js'
import { detailsHandlers } from './DetailsHandlers.js'
import { favoritesHandlers } from './FavoritesHandlers.js'
import { materialHandlers } from './MaterialHandlers.js'
import { notesHandlers } from './NotesHandlers.js'
import { quizHandlers } from './QuizHandlers.js'
import { reviewHandlers } from './ReviewHandlers.js'
import { sessionHandlers } from './SessionHandlers.js'

export const layer = HttpApiBuilder.group(ServerApi, 'OralStudy', handlers =>
  handlers.handleAll({
    ...notesHandlers,
    ...favoritesHandlers,
    ...reviewHandlers,
    ...dailyPlanHandlers,
    ...materialHandlers,
    ...sessionHandlers,
    ...quizHandlers,
    ...detailsHandlers,
  }),
)
