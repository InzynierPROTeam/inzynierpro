import { toast } from '@inzpro/ui/components/toast'
import { useMutation } from '@tanstack/react-query'
import { Effect } from 'effect'
import type React from 'react'

import { exportSharePoster } from '../actions'

type UseSharePosterExportArgs = {
  elementRef: React.RefObject<HTMLElement | null>
  filename: string
}

export const useSharePosterExport = ({ elementRef, filename }: UseSharePosterExportArgs) =>
  useMutation({
    mutationFn: async () => {
      if (elementRef.current !== null) {
        await Effect.runPromise(exportSharePoster(elementRef.current, filename))
      }
    },
    onError: () =>
      toast.add({
        type: 'error',
        title: 'Ups! Coś poszło nie tak.',
        description: 'Spróbuj ponownie później.',
      }),
  })
