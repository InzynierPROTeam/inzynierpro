import { Button, buttonVariants } from '@inzpro/ui/components/button'
import { Card, CardContent, CardFooter } from '@inzpro/ui/components/card'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { toast } from '@inzpro/ui/components/toast'
import { Link } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import { LoaderCircle, Trash2 } from 'lucide-react'
import { BackLink } from '~platform/components/BackLink'

import { useDeleteAccountMutation } from '../hooks/useDeleteAccountMutation'

export const DeleteAccountSection = () => {
  const mutation = useDeleteAccountMutation()

  const confirmDeletion = () =>
    toast
      .promise(mutation.mutateAsync(), {
        loading: { title: 'Usuwanie konta…' },
        success: { title: 'Konto zostało usunięte.' },
        error: { title: 'Nie udało się usunąć konta. Spróbuj ponownie.' },
      })
      .catch(constVoid)

  return (
    <section className="app-layout-section gap-8">
      <div className="flex flex-col gap-3">
        <BackLink fallback={{ to: '/profil' }} />
        <SectionHeader>
          <SectionHeaderContent>
            <SectionHeaderTitle render={<h1 />}>Usuń konto</SectionHeaderTitle>
            <SectionHeaderDescription>
              Od razu wylogujemy Cię ze wszystkich urządzeń, a Twoje dane usuniemy w tle.
            </SectionHeaderDescription>
          </SectionHeaderContent>
        </SectionHeader>
      </div>
      <Card>
        <CardContent className="text-muted-foreground flex flex-col gap-4 text-sm">
          <p>
            Usuniemy wszystkie dane powiązane z Twoim kontem, w tym ścieżki, historię nauki,
            notatki, ulubione pytania, XP, odznaki, serię nauki i profil.
          </p>
          <p>
            Tej operacji nie można cofnąć. Po usunięciu danych możesz założyć nowe, puste konto na
            ten sam adres e-mail.
          </p>
        </CardContent>
        <CardFooter className="justify-end gap-2 max-sm:flex-col-reverse">
          <Link
            to="/profil"
            className={buttonVariants({ variant: 'outline', className: 'max-sm:w-full' })}
          >
            Anuluj
          </Link>
          <Button
            variant="destructive"
            className="max-sm:w-full"
            disabled={mutation.isPending}
            onClick={confirmDeletion}
          >
            {mutation.isPending ? <LoaderCircle className="animate-spin" /> : <Trash2 />}
            Usuń konto
          </Button>
        </CardFooter>
      </Card>
    </section>
  )
}
