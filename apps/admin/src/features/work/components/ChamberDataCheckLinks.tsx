import type { ChamberDataCheck } from '@inzpro/api-contracts/modules/work-items/responses'
import {
  districtChamberOwner,
  generalChamberOwner,
} from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { staleContactsReason } from '@inzpro/domain/modules/work-items/chamber-data-check'
import { workTargetGeneralChamber } from '@inzpro/domain/modules/work-items/work-item'
import { Button } from '@inzpro/ui/components/button'
import { Link } from '@tanstack/react-router'
import { m } from '~admin/paraglide/messages.js'

type ChamberDataCheckLinksProps = { check: ChamberDataCheck }

export const ChamberDataCheckLinks = ({
  check: { chamberType, chamberId, reason, examSessionId },
}: ChamberDataCheckLinksProps) => (
  <div className="flex flex-wrap gap-2">
    {reason === staleContactsReason ? (
      <Button
        variant="outline"
        render={
          <Link
            to="/chamber-contacts/$ownerKind/$ownerId"
            params={{
              ownerKind:
                chamberType === workTargetGeneralChamber
                  ? generalChamberOwner
                  : districtChamberOwner,
              ownerId: chamberId,
            }}
          />
        }
      >
        {m['work.checkContacts']()}
      </Button>
    ) : (
      <Button
        variant="outline"
        render={
          <Link
            to="/chamber-process/$generalChamberId"
            params={{ generalChamberId: GeneralChamberId.make(chamberId) }}
          />
        }
      >
        {m['work.checkStageDates']()}
      </Button>
    )}
    {examSessionId && (
      <Button
        variant="outline"
        render={
          <Link
            to="/exam-sessions/$sessionId"
            params={{ sessionId: examSessionId }}
          />
        }
      >
        {m['work.checkSession']()}
      </Button>
    )}
  </div>
)
