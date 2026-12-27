import { workStatusDone } from '@inzpro/domain/modules/work-items/work-item'
import { Button } from '@inzpro/ui/components/button'
import { DialogFooter } from '@inzpro/ui/components/dialog'
import { m } from '~admin/paraglide/messages.js'

import { useChangeWorkStatusMutation } from '../hooks/useChangeWorkStatusMutation'
import { showWorkProgress, detailRoute } from '../utils'

type ConfirmPersonalDataCheckProps = { close: () => void }

export const ConfirmPersonalDataCheck: React.FC<ConfirmPersonalDataCheckProps> = ({ close }) => {
  const params = detailRoute.useParams()
  const mutation = useChangeWorkStatusMutation()

  const confirm = () =>
    showWorkProgress(
      mutation.mutateAsync(
        { params, payload: { status: workStatusDone, reply: null, overrides: [] } },
        { onSuccess: close },
      ),
    )

  return (
    <DialogFooter>
      <Button
        disabled={mutation.isPending}
        onClick={confirm}
      >
        {m['work.confirm']()}
      </Button>
    </DialogFooter>
  )
}
