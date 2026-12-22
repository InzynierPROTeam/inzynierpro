import { sourcesManagePermission, contentEditPermission } from '@inzpro/domain/common/permission'
import {
  type ContentAssetMediaType,
  pdfMediaType,
  sourcePdfUpload,
  contentImageUpload,
} from '@inzpro/domain/modules/learning-content/content-asset'
import {
  requestSourcePdfOperation,
  confirmSourcePdfOperation,
  requestContentUploadOperation,
  confirmContentUploadOperation,
} from '@inzpro/domain/modules/staff/staff-activity'

export const pdfUploadPolicy = {
  purpose: sourcePdfUpload,
  permission: sourcesManagePermission,
  request: requestSourcePdfOperation,
  confirm: confirmSourcePdfOperation,
} as const

export const imageUploadPolicy = {
  purpose: contentImageUpload,
  permission: contentEditPermission,
  request: requestContentUploadOperation,
  confirm: confirmContentUploadOperation,
} as const

export const uploadPolicy = (mediaType: ContentAssetMediaType) =>
  mediaType === pdfMediaType ? pdfUploadPolicy : imageUploadPolicy
