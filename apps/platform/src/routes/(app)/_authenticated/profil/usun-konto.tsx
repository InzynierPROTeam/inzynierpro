import { createFileRoute } from '@tanstack/react-router'
import { seo } from '~platform/config/app'
import { DeleteAccountPage } from '~platform/features/profile/DeleteAccountPage'

export const Route = createFileRoute('/(app)/_authenticated/profil/usun-konto')({
  component: DeleteAccountPage,
  head: () => ({
    meta: seo({ title: 'Usuń konto' }),
  }),
})
