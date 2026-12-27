import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { ActionDialog } from '~admin/components/ActionDialog'
import { m } from '~admin/paraglide/messages.js'

type ContactRecordActionsProps = {
  name: string
  pending: boolean
  check: () => Promise<object | void>
  remove: () => Promise<object | void>
}

export const ContactRecordActions = ({
  name,
  pending,
  check,
  remove,
}: ContactRecordActionsProps) => {
  const run = (action: () => Promise<object | void>, done: string) =>
    void toast.promise(action(), {
      loading: { title: m['contacts.saving']() },
      success: { title: done },
      error: { title: m['contacts.error']() },
    })

  return (
    <>
      <Button
        variant="outline"
        disabled={pending}
        onClick={() => run(check, m['contacts.checked']())}
      >
        {m['contacts.checkNoChanges']()}
      </Button>
      <ActionDialog
        title={m['contacts.delete']()}
        description={m['contacts.deleteHint']({ name })}
      >
        {() => (
          <Button
            variant="destructive"
            disabled={pending}
            onClick={() => run(remove, m['contacts.deleted']())}
          >
            {m['contacts.delete']()}
          </Button>
        )}
      </ActionDialog>
    </>
  )
}
