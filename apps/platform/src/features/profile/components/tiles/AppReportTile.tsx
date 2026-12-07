import { Megaphone } from 'lucide-react'
import { useState } from 'react'
import type React from 'react'
import { cx } from 'tailwind-variants'
import { AppReportDialog } from '~platform/features/submissions/components/app-report/AppReportDialog'

import { ProfileTile, profileTileActionClassName } from './ProfileTile'

type AppReportTileProps = { className?: string }

export const AppReportTile: React.FC<AppReportTileProps> = ({ className }) => {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <ProfileTile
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
