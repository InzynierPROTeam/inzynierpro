import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { useMutation } from '@tanstack/react-query'

import { createTask } from '../actions'
import { useInvalidateWork } from './useInvalidateWork'

export const useCreateTaskMutation = (onCreated: (id: WorkItemId) => void) => {
  const invalidateWork = useInvalidateWork()

  return useMutation({
    mutationKey: ['createTask'],
    mutationFn: createTask,
    onSuccess: async ({ id }) => {
      onCreated(id)
      await invalidateWork()
    },
  })
}
