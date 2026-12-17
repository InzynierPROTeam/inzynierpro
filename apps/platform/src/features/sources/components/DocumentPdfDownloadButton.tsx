import type { GetDocumentPdfDownloadRes } from '@inzpro/api-client/modules/learning-content'
import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { useMutation } from '@tanstack/react-query'
import { constVoid } from 'effect/Function'
import { Download, LoaderCircle } from 'lucide-react'
import type { ReactNode } from 'react'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { getPdfDownloadUrl } from '../actions'
import { referenceDocumentRouteApi } from '../utils'

type PdfDownloadActionProps = {
  children: ReactNode
  selectUrl: (download: GetDocumentPdfDownloadRes) => string | undefined
}

export const PdfDownloadAction = ({ children, selectUrl }: PdfDownloadActionProps) => {
  const { selectedPath } = onboardedRouteApi.useRouteContext()
  const { code } = referenceDocumentRouteApi.useParams()
  const { wydanie: editionId } = referenceDocumentRouteApi.useSearch()

  const mutation = useMutation({
    mutationFn: getPdfDownloadUrl,
  })

  const downloadPdf = () =>
    toast
      .promise(
        mutation
          .mutateAsync({
            params: { qualificationPathId: selectedPath.id, code },
            query: editionId ? { editionId } : {},
          })
          .then(download => {
            const selected = selectUrl(download)

            if (selected === undefined) {
              throw new Error('Missing official PDF')
            }

            window.location.assign(selected)
          }),
        {
          loading: { title: 'Przygotowywanie pliku…' },
          success: { title: 'Pobieranie rozpoczęte.' },
          error: () => ({ title: 'Nie udało się pobrać pliku. Spróbuj ponownie.' }),
        },
      )
      .catch(constVoid)

  return (
    <Button
      variant="outline"
      className="h-auto min-h-9 max-w-full text-start whitespace-normal"
      disabled={mutation.isPending}
      onClick={downloadPdf}
    >
      {mutation.isPending ? (
        <LoaderCircle
          aria-hidden="true"
          className="animate-spin"
        />
      ) : (
        <Download aria-hidden="true" />
      )}
      {children}
    </Button>
  )
}

export const DocumentPdfDownloadButton = () => (
  <PdfDownloadAction selectUrl={download => download.url}>Pobierz PDF</PdfDownloadAction>
)
