import { Button, type ButtonVariantProps } from '@inzpro/ui/components/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@inzpro/ui/components/dialog'
import type { sharePosterDialogCopy } from '@inzpro/utils/poster'
import { Download, LoaderCircle, Share2 } from 'lucide-react'
import type React from 'react'
import { useRef } from 'react'

import { canSharePosterFiles } from '../actions'
import { useSharePosterExportMutation } from '../hooks/useSharePosterExportMutation'
import { SharePosterFrame } from './SharePosterFrame'

const posterPreviewWidth = 288

type SharePosterCopy = (typeof sharePosterDialogCopy)[keyof typeof sharePosterDialogCopy]

type SharePosterDialogProps = {
  copy: SharePosterCopy
  filename: string
  poster: React.ReactNode
  triggerVariant?: ButtonVariantProps['variant']
  triggerClassName?: string
}

export const SharePosterDialog: React.FC<SharePosterDialogProps> = ({
  copy,
  filename,
  poster,
  triggerVariant = 'outline',
  triggerClassName,
}) => (
  <Dialog>
    <DialogTrigger
      render={
        <Button
          variant={triggerVariant}
          size="sm"
          className={triggerClassName}
        />
      }
    >
      <Share2 aria-hidden="true" />
      {copy.triggerLabel}
    </DialogTrigger>
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{copy.title}</DialogTitle>
        <DialogDescription>
          {copy.description}
          <span className="font-bold">{copy.emphasis}</span>
        </DialogDescription>
      </DialogHeader>
      <SharePosterExport
        filename={filename}
        poster={poster}
      />
    </DialogContent>
  </Dialog>
)

type SharePosterExportProps = Pick<SharePosterDialogProps, 'filename' | 'poster'>

const SharePosterExport: React.FC<SharePosterExportProps> = ({ filename, poster }) => {
  const posterRef = useRef<HTMLDivElement>(null)
  const exportMutation = useSharePosterExportMutation({ elementRef: posterRef, filename })
  const canShareFiles = canSharePosterFiles(new File([], filename, { type: 'image/png' }))
  const ExportIcon = canShareFiles ? Share2 : Download

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="w-full max-w-72">
        <SharePosterFrame
          ref={posterRef}
          previewWidth={posterPreviewWidth}
        >
          {poster}
        </SharePosterFrame>
      </div>
      <Button
        onClick={() => exportMutation.mutate()}
        disabled={exportMutation.isPending}
      >
        {exportMutation.isPending ? (
          <LoaderCircle
            aria-hidden="true"
            className="animate-spin"
          />
        ) : (
          <ExportIcon aria-hidden="true" />
        )}
        {canShareFiles ? 'Udostępnij' : 'Pobierz'}
      </Button>
    </div>
  )
}
