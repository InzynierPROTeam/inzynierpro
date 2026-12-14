import {
  moveBefore,
  type MoveDirection,
  type OralCategoryPosition,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { Option } from 'effect'

export const oralQuestionMove = (
  position: OralCategoryPosition,
  neighborPosition: OralCategoryPosition,
  direction: MoveDirection,
) => {
  const destination =
    direction === moveBefore
      ? neighborPosition - Number(position < neighborPosition)
      : neighborPosition + Number(position > neighborPosition)

  if (destination === position) {
    return Option.none()
  }

  return Option.some({
    from: Math.min(position, destination),
    to: Math.max(position, destination),
    destination,
    shift: position < destination ? -1 : 1,
  })
}
