import type { UploadedPdf } from '@inzpro/api-contracts/modules/learning-content/responses'
import { bytesPerMebibyte } from '@inzpro/domain/common/bytes'
import {
  maxPdfUploadSize,
  pdfMediaType,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { Button } from '@inzpro/ui/components/button'
import { Input } from '@inzpro/ui/components/input'
import { Label } from '@inzpro/ui/components/label'
import { toast } from '@inzpro/ui/components/toast'
import { useMutation } from '@tanstack/react-query'
import { m } from '~admin/paraglide/messages.js'

import { uploadPdf } from '../lib/upload-pdf'
import { sourceCount } from '../utils'
import { pdfUploadKey } from '../utils'

const uploadError = () =>
  m['sources.uploadError']({ limit: sourceCount(maxPdfUploadSize / bytesPerMebibyte) })

type PdfFieldProps = {
  value: typeof UploadedPdf.Type | null
  url: string | null
  onChange: (value: typeof UploadedPdf.Type | null) => void
}

export const PdfField = ({ value, url, onChange }: PdfFieldProps) => {
  const upload = useMutation({ mutationKey: pdfUploadKey, mutationFn: uploadPdf })

  const selectFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]

    if (!file) {
      return
    }

    event.target.value = ''

    if (file.size > maxPdfUploadSize || !file.size || file.type !== pdfMediaType) {
      toast.error({ title: uploadError() })

      return
    }

    const uploaded = upload.mutateAsync(file).then(asset => onChange(asset))
    void toast.promise(uploaded, {
      loading: { title: m['sources.uploading']() },
      success: { title: m['sources.saved']() },
      error: { title: uploadError() },
    })
  }

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Label className="flex-col items-start">
        {m['sources.file']()}
        <Input
          type="file"
          accept={pdfMediaType}
          disabled={upload.isPending}
          onChange={selectFile}
        />
      </Label>
      {value && (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span>{m['sources.pages']({ count: sourceCount(value.pageCount) })}</span>
          {url && (
            <a
              href={url}
              className="underline"
              target="_blank"
              rel="noreferrer"
            >
              {m['sources.open']()}
            </a>
          )}
          <Button
            type="button"
            variant="outline"
            disabled={upload.isPending}
            onClick={() => onChange(null)}
          >
            {m['sources.remove']()}
          </Button>
        </div>
      )}
    </div>
  )
}
