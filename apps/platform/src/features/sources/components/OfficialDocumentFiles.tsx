import type { ReferenceDocument } from '@inzpro/api-contracts/modules/learning-content/responses'

import { PdfDownloadAction } from './DocumentPdfDownloadButton'

type OfficialDocumentFilesProps = { files: NonNullable<ReferenceDocument['files']> }

export const OfficialDocumentFiles = ({ files }: OfficialDocumentFilesProps) => (
  <div
    className="flex min-w-0 flex-wrap gap-2"
    role="group"
    aria-label="Oficjalne pliki PDF"
  >
    {files.map(({ title, assetId }) => (
      <PdfDownloadAction
        key={assetId}
        selectUrl={download => download.files?.find(file => file.assetId === assetId)?.url}
      >
        <span className="min-w-0 wrap-anywhere">{title}</span>
      </PdfDownloadAction>
    ))}
  </div>
)
