import { Button } from '@inzpro/ui/components/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@inzpro/ui/components/dialog'
import { LogOut } from 'lucide-react'
import { useSignOutMutation } from '~platform/features/auth/hooks/useSignOutMutation'

export const RevokeAllSessionsButton = () => {
  const mutation = useSignOutMutation('all')

  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button
            variant="destructive"
            className="self-center"
          />
        }
      >
        <LogOut />
        Wyloguj ze wszystkich urządzeń
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Wyloguj ze wszystkich urządzeń</DialogTitle>
          <DialogDescription>
            Wylogujemy Cię też z tego urządzenia. Aby wrócić do nauki, zaloguj się ponownie.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Anuluj</DialogClose>
          <Button
            variant="destructive"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending ? 'Wylogowywanie…' : 'Wyloguj ze wszystkich'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
