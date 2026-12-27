import type { ManagedChambers } from '@inzpro/api-contracts/modules/admin-chambers/responses'
import {
  type DistrictChamberCode,
  districtChamberCodes,
} from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { Array as Arr } from 'effect'
import { useState } from 'react'
import { EmptyMessage } from '~admin/components/EmptyMessage'
import { SelectField } from '~admin/components/SelectField'
import { m } from '~admin/paraglide/messages.js'

import { useCreateDistrictChamberMutation } from '../hooks/useCreateDistrictChamberMutation'
import { ChamberForm } from './ChamberForm'

type NewChamberFormProps = { districtChambers: ManagedChambers['districtChambers'] }

export const NewChamberForm = ({ districtChambers }: NewChamberFormProps) => {
  const mutation = useCreateDistrictChamberMutation()
  const [picked, setPicked] = useState<DistrictChamberCode>()

  const free = districtChamberCodes.filter(
    code => !districtChambers.some(chamber => chamber.code === code),
  )

  if (!Arr.isArrayNonEmpty(free)) {
    return <EmptyMessage title={m['chambers.noCodes']()} />
  }

  const code = picked ?? free[0]

  return (
    <div className="flex w-full max-w-2xl min-w-0 flex-col gap-5">
      <SelectField
        label={m['chambers.code']()}
        value={code}
        items={free.map(value => ({ value, label: value }))}
        onChange={setPicked}
      />
      <ChamberForm
        entry={{ name: '', shortName: '', sortOrder: 0, published: false }}
        pending={mutation.isPending}
        save={entry => mutation.mutateAsync({ payload: { ...entry, code } })}
      />
    </div>
  )
}
