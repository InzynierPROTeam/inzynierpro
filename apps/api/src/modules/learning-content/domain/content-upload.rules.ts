import { sourcesManagePermission, contentEditPermission } from '@inzpro/domain/common/permission'
import {
  type ContentAssetMediaType,
  pdfMediaType,
  type ContentAssetId,
  ImageDimension,
  jpegMediaType,
  pngMediaType,
  webpMediaType,
} from '@inzpro/domain/modules/learning-content/content-asset'
import {
  requestSourcePdfOperation,
  confirmSourcePdfOperation,
  requestContentUploadOperation,
  confirmContentUploadOperation,
} from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Duration, Option, Schema } from 'effect'
import { disableTypes, imageSize, types } from 'image-size'

import type { ContentUpload, ImageDetails } from './content-upload.model.js'

export const uploadUrlLifetime = Duration.minutes(15)
export const uploadConfirmationWindow = Duration.hours(1)
export const unconfirmedUploadRetention = Duration.hours(24)

const mediaTypesByFormat = new Map([
  ['png', pngMediaType],
  ['jpg', jpegMediaType],
  ['webp', webpMediaType],
] as const)

const acceptedFormats: ReadonlySet<string> = new Set(mediaTypesByFormat.keys())

disableTypes(types.filter(type => !acceptedFormats.has(type)))

const measure = Option.liftThrowable(imageSize)

const isDimension = Schema.is(ImageDimension)

const quarterTurnedOrientations = new Set([5, 6, 7, 8])

export const readImageDetails = (bytes: Uint8Array): Option.Option<ImageDetails> =>
  Option.flatMap(measure(bytes), ({ type, width, height, orientation }) => {
    const mediaType = [...mediaTypesByFormat].find(([format]) => format === type)?.[1]
    const isTurned = orientation !== undefined && quarterTurnedOrientations.has(orientation)
    const shownWidth = isTurned ? height : width
    const shownHeight = isTurned ? width : height

    return mediaType !== undefined && isDimension(shownWidth) && isDimension(shownHeight)
      ? Option.some({ mediaType, width: shownWidth, height: shownHeight })
      : Option.none()
  })

export const stagedUploadKey = (id: ContentAssetId) => `content-uploads/${id}`

export const contentAssetKey = (id: ContentAssetId) => `content-assets/${id}`

export const isConfirmable = (upload: Pick<ContentUpload, 'createdAt'>, now: DateTime.Utc) =>
  DateTime.isLessThan(now, DateTime.addDuration(upload.createdAt, uploadConfirmationWindow))

export const unconfirmedUploadCutoff = (now: DateTime.Utc) =>
  DateTime.subtractDuration(now, unconfirmedUploadRetention)

export const pdfUploadPolicy = {
  permission: sourcesManagePermission,
  request: requestSourcePdfOperation,
  confirm: confirmSourcePdfOperation,
} as const

export const imageUploadPolicy = {
  permission: contentEditPermission,
  request: requestContentUploadOperation,
  confirm: confirmContentUploadOperation,
} as const

export const uploadPolicy = (mediaType: ContentAssetMediaType) =>
  mediaType === pdfMediaType ? pdfUploadPolicy : imageUploadPolicy
