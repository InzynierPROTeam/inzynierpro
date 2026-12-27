import type { UserId } from '@inzpro/domain/modules/identity/user'
import { useMutation } from '@tanstack/react-query'

import { tickQualificationChecklistItem } from '../actions'
import { useChecklistMarkHandlers } from './useChecklistMarkHandlers'

export const useTickChecklistItemMutation = (userId: UserId) =>
  useMutation({ mutationFn: tickQualificationChecklistItem, ...useChecklistMarkHandlers(userId) })
