import type { UserId } from '@inzpro/domain/modules/identity/user'
import { useMutation } from '@tanstack/react-query'

import { untickQualificationChecklistItem } from '../actions'
import { useChecklistMarkHandlers } from './useChecklistMarkHandlers'

export const useUntickChecklistItemMutation = (userId: UserId) =>
  useMutation({ mutationFn: untickQualificationChecklistItem, ...useChecklistMarkHandlers(userId) })
