import { ChamberRecordUsed } from '@inzpro/api-contracts/modules/admin-chambers/errors'
import type { ManagedDistrictChamber } from '@inzpro/api-contracts/modules/admin-chambers/responses'
import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { Schema } from 'effect'
import { ActionDialog } from '~admin/components/ActionDialog'
import { m } from '~admin/paraglide/messages.js'

import { useDeleteDistrictChamberMutation } from '../hooks/useDeleteDistrictChamberMutation'

type DeleteChamberProps = { chamber: ManagedDistrictChamber }

export const DeleteChamber = ({ chamber }: DeleteChamberProps) => {
  const mutation = useDeleteDistrictChamberMutation()

  const remove = () =>
    void toast.promise(mutation.mutateAsync({ params: { districtChamberId: chamber.id } }), {
      loading: { title: m['chambers.saving']() },
      success: { title: m['chambers.deleted']() },
      error: error => ({
        title: Schema.is(ChamberRecordUsed)(error) ? m['chambers.used']() : m['chambers.error'](),
      }),
    })

  return (
    <ActionDialog
      title={m['chambers.delete']()}
      description={m['chambers.deleteHint']({ name: chamber.name })}
    >
      {() => (
        <Button
          variant="destructive"
          disabled={mutation.isPending}
          onClick={remove}
        >
          {m['chambers.delete']()}
        </Button>
      )}
    </ActionDialog>
  )
}
