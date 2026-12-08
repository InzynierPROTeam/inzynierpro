import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { reportedInMyChamberOralQuestionScope } from '@inzpro/domain/modules/oral-study/oral-study-session'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@inzpro/ui/components/dialog'
import { ItemActions, ItemDescription, ItemTitle } from '@inzpro/ui/components/item'
import { Switch } from '@inzpro/ui/components/switch'
import { Landmark } from 'lucide-react'
import type React from 'react'
import { useId, useState } from 'react'
import { DistrictChamberChooser } from '~platform/features/chambers/components/DistrictChamberChooser'
import {
  SessionDetail,
  SessionDetailContent,
  SessionDetailIcon,
} from '~platform/features/learningSession/components/SessionDetails'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { useOralQuestionScope } from '../hooks/useOralQuestionScope'
import { oralChamberFilterStore } from '../stores'

type OralChamberFilterProps = {
  reportedQuestionCount: QuestionCount | null
  beforeChange?: () => Promise<void>
}

export const OralChamberFilter: React.FC<OralChamberFilterProps> = ({
  reportedQuestionCount,
  beforeChange,
}) => {
  const { selectedPath } = onboardedRouteApi.useRouteContext()
  const questionScope = useOralQuestionScope()
  const [isChooserOpen, setIsChooserOpen] = useState(false)
  const labelId = useId()

  const applyFilter = async (enabled: boolean) => {
    await beforeChange?.()
    oralChamberFilterStore.set(selectedPath.id, enabled)
  }

  const changeFilter = (enabled: boolean) =>
    selectedPath.districtChamber === null ? setIsChooserOpen(true) : void applyFilter(enabled)

  const enableAfterChoosing = () => {
    setIsChooserOpen(false)
    void applyFilter(true)
  }

  return (
    <SessionDetail>
      <SessionDetailIcon>
        <Landmark />
      </SessionDetailIcon>
      <SessionDetailContent>
        <ItemTitle
          id={labelId}
          className="line-clamp-none text-base font-normal"
        >
          Tylko pytania zgłoszone w mojej izbie
          {reportedQuestionCount !== null && ` (${reportedQuestionCount})`}
        </ItemTitle>
        <ItemDescription className="line-clamp-none">
          Na egzaminie mogą pojawić się także inne pytania z Twojej ścieżki.
        </ItemDescription>
      </SessionDetailContent>
      <ItemActions>
        <Switch
          aria-labelledby={labelId}
          checked={questionScope === reportedInMyChamberOralQuestionScope}
          onCheckedChange={changeFilter}
        />
      </ItemActions>
      <Dialog
        open={isChooserOpen}
        onOpenChange={setIsChooserOpen}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Wybierz izbę okręgową</DialogTitle>
            <DialogDescription>
              Pokażemy pytania zgłoszone w izbie, w której zdajesz egzamin.
            </DialogDescription>
          </DialogHeader>
          <DistrictChamberChooser
            path={selectedPath}
            onSaved={enableAfterChoosing}
          />
        </DialogContent>
      </Dialog>
    </SessionDetail>
  )
}
