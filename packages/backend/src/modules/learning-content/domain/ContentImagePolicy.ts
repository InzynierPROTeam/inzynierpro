import { contentEditPermission } from '@inzpro/domain/common/permission'
import { contentImageUpload } from '@inzpro/domain/modules/learning-content/content-asset'
import {
  requestContentUploadOperation,
  confirmContentUploadOperation,
} from '@inzpro/domain/modules/staff/staff-activity'

export const imageUploadPolicy = {
  purpose: contentImageUpload,
  permission: contentEditPermission,
  request: requestContentUploadOperation,
  confirm: confirmContentUploadOperation,
} as const
