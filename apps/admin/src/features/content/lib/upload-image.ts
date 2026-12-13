import { ByteSize, ImageMediaType } from '@inzpro/domain/modules/learning-content/content-asset'
import { Schema } from 'effect'

import { confirmContentUpload, requestContentUpload } from '../actions'

export const uploadContentImage = async (file: File) => {
  const mediaType = Schema.decodeUnknownSync(ImageMediaType)(file.type)

  const { assetId, uploadUrl } = await requestContentUpload({
    payload: { mediaType, size: ByteSize.make(file.size) },
  })

  const stored = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'content-type': mediaType },
    body: file,
  })

  if (!stored.ok) {
    throw new Error(`The file storage refused the upload with status ${stored.status}`)
  }

  const { url } = await confirmContentUpload({ params: { assetId } })

  return { id: assetId, url }
}
