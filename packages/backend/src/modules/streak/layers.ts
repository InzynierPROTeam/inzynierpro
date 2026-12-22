import { Layer } from 'effect'

import { StreakDataService } from './application/LearnerDataService.js'
import { StreakActivityService } from './application/StreakActivityService.js'
import * as StreakReaderPostgres from './infrastructure/SqlStreakReader.js'
import * as StreakRepositoryPostgres from './infrastructure/SqlStreakRepository.js'

export const adapters = Layer.mergeAll(StreakReaderPostgres.layer, StreakRepositoryPostgres.layer)
export const services = Layer.mergeAll(StreakActivityService.layer, StreakDataService.layer)
