import { Option } from 'effect'
import type { EditorialPreview } from '~backend/modules/learning-content/public.js'
import { toResolvedRichContentResponse } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'
import type { ContentAssetAddresses } from '~backend/runtime/storage/ContentAssetService.js'

export type WithPreview = { readonly preview: Option.Option<EditorialPreview> }

export const previewContents = ({ preview }: WithPreview) =>
  Option.toArray(preview).flatMap(({ oralBody, solution }) => [
    ...Option.toArray(oralBody),
    solution,
  ])

export const toPreviewResponse = (
  preview: EditorialPreview | null,
  addresses: ContentAssetAddresses,
) => ({
  questionText: preview?.questionText ?? null,
  answers: preview?.answers ?? [],
  oralBody:
    preview && Option.isSome(preview.oralBody)
      ? toResolvedRichContentResponse(preview.oralBody.value, addresses)
      : null,
  solution: preview ? toResolvedRichContentResponse(preview.solution, addresses) : null,
})
