import { Layer } from 'effect'

import { LearningRewardsService } from './application/AwardXpService.js'
import { XpDataService } from './application/LearnerDataService.js'
import * as XpReaderPostgres from './infrastructure/SqlLearningXpReader.js'
import * as XpRepositoryPostgres from './infrastructure/SqlLearningXpRepository.js'

export const adapters = Layer.mergeAll(XpReaderPostgres.layer, XpRepositoryPostgres.layer)
export const services = XpDataService.layer
export const workflows = LearningRewardsService.layer
