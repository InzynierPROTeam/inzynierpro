import type { UserId } from '@inzpro/domain/modules/identity/user'
import { learningXpQueryOptions } from '@inzpro/queries/modules/learning-xp/queries'
import { useQueryClient } from '@tanstack/react-query'
import { useRef } from 'react'
import { apiHttpClient } from '~platform/lib/api-client'

import { bricksFlightStore } from '../stores'
import { brickShares, centerOf } from '../utils/bricks-flight'
import { findBricksTarget } from '../utils/bricks-target'
import { type EarnedLearningXp, earnedXpOf } from '../utils/rewards'

export const useLaunchBricks = (userId: UserId) => {
  const client = useQueryClient()
  const origin = useRef<DOMRect | null>(null)

  const captureOrigin = (element: Element) => {
    origin.current = element.getBoundingClientRect()
  }

  const captureSubmitter = (event: SubmitEvent) => {
    origin.current = event.submitter?.getBoundingClientRect() ?? null
  }

  const launch = (earned: EarnedLearningXp) => {
    const shares = brickShares(earnedXpOf(earned))
    const target = findBricksTarget()

    if (
      origin.current === null ||
      target === null ||
      shares.length === 0 ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return
    }

    const { queryKey } = learningXpQueryOptions(apiHttpClient, userId)

    const totalWithEarned =
      client.isFetching({ queryKey }) > 0 ? null : (client.getQueryData(queryKey)?.total ?? null)

    bricksFlightStore.launch(
      { from: centerOf(origin.current), to: centerOf(target.getBoundingClientRect()), shares },
      totalWithEarned,
    )
  }

  return { captureOrigin, captureSubmitter, launch }
}
