import type { OffsetPaginationMeta } from '@inzpro/api-contracts/utils/pagination'
import { Button } from '@inzpro/ui/components/button'
import { m } from '~admin/paraglide/messages.js'

type PageControlsProps = {
  meta: typeof OffsetPaginationMeta.Type
  onPageChange: (page: number) => void
}

export const PageControls = ({ meta, onPageChange }: PageControlsProps) => {
  if (meta.total <= meta.limit && meta.page === 1) {
    return null
  }

  return (
    <div className="flex gap-2">
      <Button
        type="button"
        variant="ghost"
        disabled={meta.page === 1}
        onClick={() => onPageChange(meta.page - 1)}
      >
        {m['common.previousPage']()}
      </Button>
      <Button
        type="button"
        variant="ghost"
        disabled={meta.offset + meta.limit >= meta.total}
        onClick={() => onPageChange(meta.page + 1)}
      >
        {m['common.nextPage']()}
      </Button>
    </div>
  )
}
