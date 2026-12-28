import type { ConnectedApp } from '@inzpro/api-contracts/modules/connected-apps/responses'
import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { ActionDialog } from '~admin/components/ActionDialog'
import { m } from '~admin/paraglide/messages.js'

import { useDisconnectAppMutation } from '../hooks/useDisconnectAppMutation'

type DisconnectAppProps = { app: ConnectedApp }

export const DisconnectApp = ({ app }: DisconnectAppProps) => {
  const mutation = useDisconnectAppMutation()

  const disconnect = () =>
    void toast.promise(mutation.mutateAsync({ params: { clientId: app.clientId } }), {
      loading: { title: m['connectedApps.disconnecting']() },
      success: { title: m['connectedApps.disconnected']() },
      error: { title: m['connectedApps.disconnectFailed']() },
    })

  return (
    <ActionDialog
      title={m['connectedApps.disconnect']()}
      description={m['connectedApps.disconnectDescription']({
        name: app.name ?? m['connectedApps.unnamed'](),
      })}
    >
      {() => (
        <Button
          variant="destructive"
          disabled={mutation.isPending}
          onClick={disconnect}
        >
          {m['connectedApps.disconnect']()}
        </Button>
      )}
    </ActionDialog>
  )
}
