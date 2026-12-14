import { Layer } from 'effect'

import { StreakDataService } from './application/learner-data.service.js'
import { StreakActivityService } from './application/streak-activity.service.js'
import * as StreakReaderPostgres from './infrastructure/streak.reader.postgres.js'
import * as StreakRepositoryPostgres from './infrastructure/streak.repository.postgres.js'

export const adapters = Layer.mergeAll(StreakReaderPostgres.layer, StreakRepositoryPostgres.layer)
export const services = Layer.mergeAll(StreakActivityService.layer, StreakDataService.layer)
