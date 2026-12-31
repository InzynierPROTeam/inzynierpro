import { Schema } from 'effect'

export const proposedImage = 'proposed'
export const confirmedImage = 'confirmed'
export const cancelledImage = 'cancelled'
export const imageAtEnd = 'end'
export const checkImageField = 'knowledge_check'
export const illustration = 'illustration'

export const imageStatuses = [
  proposedImage,
  confirmedImage,
  'rejected',
  cancelledImage,
  'fulfilled',
] as const

export const ImageStatus = Schema.Literals(imageStatuses)

export const ImageField = Schema.Literals(['explanation', 'answer', checkImageField])
export const ImageKind = Schema.Literals([illustration, 'act_figure'])

export const ImageReason = Schema.Literals([
  'spatial',
  'dimensions',
  'sequence',
  'comparison',
  'recognition',
])

export const ImagePlacement = Schema.Union([
  Schema.Literal(imageAtEnd),
  Schema.Int.check(Schema.isGreaterThan(0)),
])

export const DecisionStatus = Schema.Literals([confirmedImage, 'rejected', cancelledImage])
