import { Api } from '@inzpro/api-contracts/api'
import { HttpApiBuilder } from 'effect/http-api'

import { dailyPlanHandlers } from './daily-plan.handlers.js'
import { detailsHandlers } from './details.handlers.js'
import { favoritesHandlers } from './favorites.handlers.js'
import { materialHandlers } from './material.handlers.js'
import { notesHandlers } from './notes.handlers.js'
import { quizHandlers } from './quiz.handlers.js'
import { reviewHandlers } from './review.handlers.js'
import { sessionHandlers } from './session.handlers.js'

export const layer = HttpApiBuilder.group(Api, 'OralStudy', handlers =>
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
