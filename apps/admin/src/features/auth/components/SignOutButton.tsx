import { Button } from '@inzpro/ui/components/button'
import { LoaderCircle, LogOut } from 'lucide-react'
import { m } from '~admin/paraglide/messages.js'

import { useSignOutMutation } from '../hooks/useSignOutMutation'

type SignOutButtonProps = {
  className?: string
}

export const SignOutButton: React.FC<SignOutButtonProps> = ({ className }) => {
  const mutation = useSignOutMutation()

  const signOut = () => mutation.mutate(undefined)

  return (
    <Button
      variant="ghost"
      className={className}
      onClick={signOut}
      disabled={mutation.isPending}
    >
      {mutation.isPending ? <LoaderCircle className="animate-spin" /> : <LogOut />}
      {m['common.signOut']()}
    </Button>
  )
}
