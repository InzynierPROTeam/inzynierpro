import { buttonVariants } from '@inzpro/ui/components/button'
import { Link } from '@tanstack/react-router'

import { SignOutButton } from './SignOutButton'

export const ProfileAccountActionsSection = () => (
  <section
    aria-label="Sesja i konto"
    className="app-layout-section items-center gap-3"
  >
    <SignOutButton />
    <Link
      to="/profil/usun-konto"
      className={buttonVariants({ variant: 'link', size: 'sm', className: 'text-destructive' })}
    >
      Usuń konto
    </Link>
  </section>
)
