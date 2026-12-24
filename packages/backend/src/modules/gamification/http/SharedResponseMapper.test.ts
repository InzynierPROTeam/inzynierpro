import { describe, expect, it } from '@effect/vitest'
import { LearningRewards } from '@inzpro/api-contracts/modules/learning-xp/responses'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { Option, Schema } from 'effect'

import { noRewards } from '../domain/Reward.js'
import * as SharedResponseMapper from './SharedResponseMapper.js'

const granted = {
  roundReward: Option.some({ part: 'written' as const, xp: LearningXp.make(1000) }),
  badges: [{ code: 'first_written_round' as const, xp: LearningXp.make(50) }],
}

describe('SharedResponseMapper', () => {
  it.each([
    [noRewards, { roundReward: null, badges: [] }],
    [granted, { roundReward: { part: 'written', xp: 1000 }, badges: granted.badges }],
  ])('maps the rewards %o', (rewards, expected) => {
    const response = SharedResponseMapper.toResponse(rewards)

    Schema.encodeSync(Schema.toCodecJson(LearningRewards))(response)

    expect(response).toEqual(expected)
  })
})
