import type { PublishExamBlueprintRequest } from '@inzpro/api-client/modules/admin-exam-blueprints'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { BackLink } from '~admin/components/BackLink'
import { m } from '~admin/paraglide/messages.js'

import { publishExamBlueprint } from '../actions'
import { useInvalidateBlueprints } from '../hooks/useInvalidateBlueprints'
import { BlueprintForm } from './BlueprintForm'
import { BlueprintOptions } from './BlueprintOptions'

export const NewBlueprintSection = () => {
  const invalidate = useInvalidateBlueprints()
  const navigate = useNavigate()

  const mutation = useMutation({
    mutationFn: publishExamBlueprint,
    onSuccess: async ({ id }) => {
      await invalidate()
      await navigate({
        to: '/mock-exam-blueprints/$blueprintId',
        params: { blueprintId: id },
        replace: true,
      })
    },
  })

  const publish = async (payload: PublishExamBlueprintRequest['payload']) => {
    await mutation.mutateAsync({ payload })
  }

  return (
    <section className="app-layout-section gap-6">
      <BackLink fallback={{ to: '/mock-exam-blueprints' }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>{m['mockExamBlueprints.add']()}</SectionHeaderTitle>
        </SectionHeaderContent>
      </SectionHeader>
      <BlueprintOptions>
        {options => (
          <BlueprintForm
            documents={options.documents}
            pending={mutation.isPending}
            publish={publish}
          />
        )}
      </BlueprintOptions>
    </section>
  )
}
