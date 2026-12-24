import { Layer } from 'effect'

import { AccountProgress } from './application/AccountProgress.js'
import { GamificationAccountData } from './application/GamificationAccountData.js'
import { LearningRewards } from './application/LearningRewards.js'
import { StreakProgress } from './application/StreakProgress.js'
import * as LearningXpHandlers from './http/LearningXpHandlers.js'
import * as RankingHandlers from './http/RankingHandlers.js'
import * as StreakHandlers from './http/StreakHandlers.js'
import * as SqlProgressReader from './infrastructure/persistence/SqlProgressReader.js'
import * as SqlRankingReader from './infrastructure/persistence/SqlRankingReader.js'
import * as SqlStreakRepository from './infrastructure/persistence/SqlStreakRepository.js'
import * as SqlXpLedgerRepository from './infrastructure/persistence/SqlXpLedgerRepository.js'

export const adapters = Layer.mergeAll(
  SqlProgressReader.layer,
  SqlRankingReader.layer,
  SqlStreakRepository.layer,
  SqlXpLedgerRepository.layer,
)

export const services = Layer.mergeAll(
  AccountProgress.layer,
  GamificationAccountData.layer,
  LearningRewards.layer.pipe(Layer.provide(StreakProgress.layer)),
)

export const handlers = Layer.mergeAll(
  LearningXpHandlers.layer,
  RankingHandlers.layer,
  StreakHandlers.layer,
)
