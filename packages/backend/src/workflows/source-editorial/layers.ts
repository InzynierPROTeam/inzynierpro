import { Layer } from 'effect'

import * as SourceEditorialHandlers from './http/SourceEditorialHandlers.js'
import * as WorkReviewHandlers from './http/WorkReviewHandlers.js'
import * as EliBuildHandler from './jobs/EliBuildHandler.js'

export const handlers = Layer.mergeAll(SourceEditorialHandlers.layer, WorkReviewHandlers.layer)

export const handleEliBuild = EliBuildHandler.handle
