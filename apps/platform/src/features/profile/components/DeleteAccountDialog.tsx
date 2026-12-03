import { Button } from '@inzpro/ui/components/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@inzpro/ui/components/dialog'
import { toast } from '@inzpro/ui/components/toast'
import { constVoid } from 'effect/Function'
import { LoaderCircle, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { useDeleteAccount } from '../hooks/useDeleteAccount'

export const DeleteAccountDialog = () => {
  const [isOpen, setIsOpen] = useState(false)
  const mutation = useDeleteAccount()

  const confirmDeletion = () =>
    toast
      .promise(mutation.mutateAsync(), {
        loading: { title: 'Usuwanie konta…' },
        success: { title: 'Konto zostało usunięte.' },
        error: { title: 'Nie udało się usunąć konta. Spróbuj ponownie.' },
      })
      .catch(constVoid)

  return (
    <Dialog
      open={isOpen}
      onOpenChange={setIsOpen}
    >
      <DialogTrigger render={<Button variant="destructive" />}>
        <Trash2 />
        Usuń konto
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Usunąć konto?</DialogTitle>
          <DialogDescription>
            Od razu wylogujemy Cię ze wszystkich urządzeń, a Twoje dane usuniemy w tle.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3 text-sm">
          <div className="flex flex-col gap-1">
            <p className="font-medium">Usuniemy:</p>
            <ul className="text-muted-foreground list-disc pl-5">
              <li>ścieżki, cele egzaminacyjne i całą historię nauki,</li>
              <li>egzaminy próbne, powtórki i plany dnia,</li>
              <li>notatki i ulubione pytania,</li>
              <li>XP, odznaki, miejsce w rankingu i profil publiczny,</li>
              <li>serię dni nauki i mosty,</li>
              <li>checklisty formalności i feedback po egzaminie,</li>
              <li>powiadomienia,</li>
              <li>nazwę profilu i dane logowania.</li>
            </ul>
          </div>
          <div className="flex flex-col gap-1">
            <p className="font-medium">Zostaną:</p>
            <ul className="text-muted-foreground list-disc pl-5">
              <li>
                zgłoszenia błędów pytań, pytania z egzaminu i zgłoszenia problemów lub pomysłów,
                podpisane jako „usunięty użytkownik”,
              </li>
              <li>anonimowe statystyki pytań, z których nie da się Cię rozpoznać.</li>
            </ul>
          </div>
          <p className="text-muted-foreground">
            Tej operacji nie można cofnąć. Po usunięciu danych możesz założyć nowe, puste konto na
            ten sam adres e-mail.
          </p>
        </div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            variant="outline"
            disabled={mutation.isPending}
            onClick={() => setIsOpen(false)}
          >
            Anuluj
          </Button>
          <Button
            variant="destructive"
            disabled={mutation.isPending}
            onClick={confirmDeletion}
          >
            {mutation.isPending && <LoaderCircle className="animate-spin" />}
            Usuń konto
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
