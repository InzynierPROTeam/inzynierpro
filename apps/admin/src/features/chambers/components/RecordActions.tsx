import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { ActionDialog } from '~admin/components/ActionDialog'
import { m } from '~admin/paraglide/messages.js'

type RecordActionsProps = {
  name: string
  pending: boolean
  check: () => Promise<object | void>
  remove?: () => Promise<object | void>
}

export const RecordActions = ({ name, pending, check, remove }: RecordActionsProps) => {
  const run = (action: () => Promise<object | void>, done: string) =>
    void toast.promise(action(), {
      loading: { title: m['records.saving']() },
      success: { title: done },
      error: { title: m['records.error']() },
    })

  return (
    <>
      <Button
        variant="outline"
        disabled={pending}
        onClick={() => run(check, m['records.checked']())}
      >
        {m['records.checkNoChanges']()}
      </Button>
      {remove && (
        <ActionDialog
          title={m['records.delete']()}
          description={m['records.deleteHint']({ name })}
        >
          {() => (
            <Button
              variant="destructive"
              disabled={pending}
              onClick={() => run(remove, m['records.deleted']())}
            >
              {m['records.delete']()}
            </Button>
          )}
        </ActionDialog>
      )}
    </>
  )
}
