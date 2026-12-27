import { toast } from '@inzpro/ui/components/toast'
import { useMutation } from '@tanstack/react-query'

import { downloadDocumentPackage } from '../actions'

export const useDownloadDocumentPackageMutation = () =>
  useMutation({
    mutationFn: downloadDocumentPackage,
    onSuccess: () => toast.success('Pakiet PDF został pobrany.'),
  })
