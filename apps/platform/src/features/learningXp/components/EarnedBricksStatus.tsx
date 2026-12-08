import type React from 'react'

import { BricksAmount } from './BricksAmount'

type EarnedBricksStatusProps = { amount: number }

export const EarnedBricksStatus: React.FC<EarnedBricksStatusProps> = ({ amount }) =>
  amount > 0 && (
    <p
      role="status"
      className="sr-only"
    >
      +<BricksAmount amount={amount} />
    </p>
  )
