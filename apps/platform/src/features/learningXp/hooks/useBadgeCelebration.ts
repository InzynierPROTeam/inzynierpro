import type { LearningRewards } from '@inzpro/api-contracts/modules/learning-xp/responses'
import { createContext, useContext } from 'react'

export type Celebration = {
  rewards: LearningRewards
  afterFeedback: boolean
}

export const BadgeCelebrationContext = createContext<((celebration: Celebration) => void) | null>(
  null,
)

export const useBadgeCelebration = () => useContext(BadgeCelebrationContext)
