import { useMutation } from '@tanstack/react-query'

import { uploadPdf } from '../lib/upload-pdf'
import { pdfUploadKey } from '../utils'

export const useUploadPdfMutation = () =>
  useMutation({ mutationKey: pdfUploadKey, mutationFn: uploadPdf })
