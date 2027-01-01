import { Schema } from 'effect'

export const proposedImage = 'proposed'
export const rejectedImage = 'rejected'
export const fulfilledImage = 'fulfilled'
export const confirmedImage = 'confirmed'
export const cancelledImage = 'cancelled'
export const imageAtEnd = 'end'
export const checkImageField = 'knowledge_check'
export const illustration = 'illustration'

export const imageStatuses = [
  proposedImage,
  confirmedImage,
  rejectedImage,
  cancelledImage,
  fulfilledImage,
] as const

export const ImageStatus = Schema.Literals(imageStatuses)

export const imageFields = ['explanation', 'answer', checkImageField] as const
export const ImageField = Schema.Literals(imageFields)
export const imageKinds = [illustration, 'act_figure'] as const
export const ImageKind = Schema.Literals(imageKinds)

export const imageReasons = [
  'spatial',
  'dimensions',
  'sequence',
  'comparison',
  'recognition',
] as const

export const ImageReason = Schema.Literals(imageReasons)

export const ImagePlacement = Schema.Union([
  Schema.Literal(imageAtEnd),
  Schema.Int.check(Schema.isGreaterThan(0)),
])

export const imageReviewStatuses = [confirmedImage, rejectedImage] as const
export const imageDecisionStatuses = [...imageReviewStatuses, cancelledImage] as const
export const DecisionStatus = Schema.Literals(imageDecisionStatuses)
