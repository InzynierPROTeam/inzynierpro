import { NewDistrictChamberPayload } from '@inzpro/api-contracts/modules/admin-chambers/requests'
import type { ManagedChambers } from '@inzpro/api-contracts/modules/admin-chambers/responses'
import { districtChamberCodes } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { Array as Arr, Schema } from 'effect'
import { EmptyMessage } from '~admin/components/EmptyMessage'
import { m } from '~admin/paraglide/messages.js'

import { useCreateDistrictChamberMutation } from '../hooks/useCreateDistrictChamberMutation'
import { ChamberForm } from './ChamberForm'

type NewChamberFormProps = { districtChambers: ManagedChambers['districtChambers'] }

export const NewChamberForm = ({ districtChambers }: NewChamberFormProps) => {
  const mutation = useCreateDistrictChamberMutation()

  const free = districtChamberCodes.filter(
    code => !districtChambers.some(chamber => chamber.code === code),
  )

  if (!Arr.isArrayNonEmpty(free)) {
    return <EmptyMessage title={m['chambers.noCodes']()} />
  }

  return (
    <ChamberForm
      entry={{
        code: free[0],
        name: '',
        shortName: '',
        sortOrder: 0,
        published: false,
        sourceUrl: '',
      }}
      codes={free}
      pending={mutation.isPending}
      save={async entry =>
        mutation.mutateAsync({
          payload: Schema.decodeUnknownSync(NewDistrictChamberPayload)(entry),
        })
      }
    />
  )
}
