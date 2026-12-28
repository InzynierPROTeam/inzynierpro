import type { WorkItem } from '@inzpro/api-contracts/modules/work-items/responses'
import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { m } from '~admin/paraglide/messages.js'

import { useApplyChamberUpdateMutation } from '../hooks/useApplyChamberUpdateMutation'
import { useRejectChamberUpdateMutation } from '../hooks/useRejectChamberUpdateMutation'

type ChamberUpdateDecisionProps = { itemId: WorkItem['id']; isOutdated: boolean }

export const ChamberUpdateDecision = ({ itemId, isOutdated }: ChamberUpdateDecisionProps) => {
  const apply = useApplyChamberUpdateMutation()
  const reject = useRejectChamberUpdateMutation()
  const isPending = apply.isPending || reject.isPending

  const applyUpdate = () =>
    void toast.promise(apply.mutateAsync({ params: { itemId } }), {
      loading: { title: m['chamberUpdates.applying']() },
      success: { title: m['chamberUpdates.applied']() },
      error: { title: m['chamberUpdates.failed']() },
    })

  const rejectUpdate = () =>
    void toast.promise(reject.mutateAsync({ params: { itemId } }), {
      loading: { title: m['chamberUpdates.rejecting']() },
      success: { title: m['chamberUpdates.rejected']() },
      error: { title: m['chamberUpdates.failed']() },
    })

  return (
    <div className="flex flex-wrap gap-3">
      <Button
        type="button"
        disabled={isPending || isOutdated}
        onClick={applyUpdate}
      >
        {m['chamberUpdates.apply']()}
      </Button>
      <Button
        type="button"
        variant="outline"
        disabled={isPending}
        onClick={rejectUpdate}
      >
        {m['chamberUpdates.reject']()}
      </Button>
    </div>
  )
}
