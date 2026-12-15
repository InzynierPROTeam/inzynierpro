import { ByteSize, pdfMediaType } from '@inzpro/domain/modules/learning-content/content-asset'

import { requestSourcePdf, confirmSourcePdf } from '../actions'

export const uploadPdf = async (file: File) => {
  const { assetId, uploadUrl } = await requestSourcePdf({
    payload: { size: ByteSize.make(file.size) },
  })

  const stored = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'content-type': pdfMediaType },
    body: file,
  })

  if (!stored.ok) {
    throw new Error('PDF upload failed')
  }

  return confirmSourcePdf({ params: { assetId } })
}
