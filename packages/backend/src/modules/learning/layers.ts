import { Layer } from 'effect'

import { DailyPlans } from './application/DailyPlans.js'
import { ReviewScheduler } from './application/ReviewScheduler.js'
import * as SqlDailyPlanRepository from './infrastructure/persistence/SqlDailyPlanRepository.js'

export const adapters = SqlDailyPlanRepository.layer

export const services = Layer.mergeAll(DailyPlans.layer, ReviewScheduler.layer)
