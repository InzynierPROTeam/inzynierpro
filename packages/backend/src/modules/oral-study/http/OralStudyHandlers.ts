import { HttpApiBuilder } from 'effect/http-api'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as MaterialHandlers from './MaterialHandlers.js'
import * as PersonalHandlers from './PersonalHandlers.js'
import * as QuizHandlers from './QuizHandlers.js'
import * as ReviewHandlers from './ReviewHandlers.js'
import * as SessionHandlers from './SessionHandlers.js'

export const layer = HttpApiBuilder.group(ServerApi, 'OralStudy', handlers =>
  handlers
    .handleAll(MaterialHandlers.handlers)
    .handleAll(SessionHandlers.handlers)
    .handleAll(QuizHandlers.handlers)
    .handleAll(ReviewHandlers.handlers)
    .handleAll(PersonalHandlers.handlers),
)
