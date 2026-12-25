import { Layer } from 'effect'

import * as IntakeHandlers from './http/IntakeHandlers.js'
import * as WorkSubmissionHandlers from './http/WorkSubmissionHandlers.js'

export const handlers = Layer.mergeAll(IntakeHandlers.layer, WorkSubmissionHandlers.layer)
