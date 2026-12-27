import { useMutation } from '@tanstack/react-query'

import { publishExamBlueprintVersion } from '../actions'
import { useInvalidateBlueprints } from './useInvalidateBlueprints'

export const usePublishExamBlueprintVersionMutation = () => {
  const invalidate = useInvalidateBlueprints()

  return useMutation({
    mutationFn: publishExamBlueprintVersion,
    onSuccess: invalidate,
  })
}
