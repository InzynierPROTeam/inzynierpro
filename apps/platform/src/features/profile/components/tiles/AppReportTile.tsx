import { Megaphone } from 'lucide-react'
import { useState } from 'react'
import type React from 'react'
import { cx } from 'tailwind-variants'
import { AppReportDialog } from '~platform/features/submissions/components/app-report/AppReportDialog'

import { ProfileTile, profileTileActionClassName } from './ProfileTile'

type AppReportTileProps = Pick<React.ComponentProps<typeof ProfileTile>, 'className' | 'size'>

export const AppReportTile: React.FC<AppReportTileProps> = ({ className, size }) => {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <ProfileTile
        size={size}
        icon={<Megaphone />}
        description="Napisz, co nie działa albo co możemy ulepszyć"
        className={className}
        action={
          <button
            type="button"
            className={cx(profileTileActionClassName, 'cursor-pointer text-start')}
            onClick={() => setIsOpen(true)}
          >
            Zgłoś problem lub pomysł
          </button>
        }
      />
      <AppReportDialog
        open={isOpen}
        onOpenChange={setIsOpen}
      />
    </>
  )
}
