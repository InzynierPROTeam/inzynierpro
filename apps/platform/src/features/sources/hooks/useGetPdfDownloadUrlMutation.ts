import { useMutation } from '@tanstack/react-query'

import { getPdfDownloadUrl } from '../actions'

export const useGetPdfDownloadUrlMutation = () =>
  useMutation({
    mutationFn: getPdfDownloadUrl,
  })
