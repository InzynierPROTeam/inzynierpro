export const bricksTotalTarget = 'total'
export const bricksProfileTarget = 'profile'

const bricksTargetsByPriority = [bricksTotalTarget, bricksProfileTarget] as const

export const findBricksTarget = () =>
  bricksTargetsByPriority
    .flatMap(target =>
      Array.from(document.querySelectorAll<HTMLElement>(`[data-bricks-target="${target}"]`)),
    )
    .find(element => element.getClientRects().length > 0) ?? null
