import { Layer } from 'effect'

import * as OralDraftsHandlers from './http/OralDraftsHandlers.js'
import * as WrittenDraftsHandlers from './http/WrittenDraftsHandlers.js'

export const handlers = Layer.mergeAll(WrittenDraftsHandlers.layer, OralDraftsHandlers.layer)
