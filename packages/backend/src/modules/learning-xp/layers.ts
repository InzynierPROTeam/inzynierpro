import { Layer } from 'effect'

import { LearningRewardsService } from './application/award-xp.service.js'
import { XpDataService } from './application/learner-data.service.js'
import * as XpReaderPostgres from './infrastructure/learning-xp.reader.postgres.js'
import * as XpRepositoryPostgres from './infrastructure/learning-xp.repository.postgres.js'

export const adapters = Layer.mergeAll(XpReaderPostgres.layer, XpRepositoryPostgres.layer)
export const services = XpDataService.layer
export const workflows = LearningRewardsService.layer
