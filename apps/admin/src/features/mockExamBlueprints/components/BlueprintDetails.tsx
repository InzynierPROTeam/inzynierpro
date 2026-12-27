import type { PublishExamBlueprintRequest } from '@inzpro/api-client/modules/admin-exam-blueprints'
import type {
  ExamBlueprintOptions,
  ManagedExamBlueprint,
} from '@inzpro/api-contracts/modules/exam-blueprints/responses'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { useMutation } from '@tanstack/react-query'
import { m } from '~admin/paraglide/messages.js'

import { publishExamBlueprintVersion } from '../actions'
import { useInvalidateBlueprints } from '../hooks/useInvalidateBlueprints'
import { BlueprintAssignment } from './BlueprintAssignment'
import { BlueprintForm } from './BlueprintForm'

type BlueprintDetailsProps = {
  blueprint: ManagedExamBlueprint
  options: ExamBlueprintOptions
}

export const BlueprintDetails = ({ blueprint, options }: BlueprintDetailsProps) => {
  const invalidate = useInvalidateBlueprints()

  const mutation = useMutation({
    mutationFn: publishExamBlueprintVersion,
    onSuccess: invalidate,
  })

  const publish = async (payload: PublishExamBlueprintRequest['payload']) => {
    await mutation.mutateAsync({ params: { blueprintId: blueprint.id }, payload })
  }

  return (
    <>
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>
            {m['mockExamBlueprints.version']({ version: blueprint.version })}
          </SectionHeaderTitle>
        </SectionHeaderContent>
      </SectionHeader>
      <BlueprintAssignment
        blueprint={blueprint}
        paths={options.paths}
      />
      <h2 className="text-lg font-medium">{m['mockExamBlueprints.newVersion']()}</h2>
      <BlueprintForm
        key={blueprint.version}
        blueprint={blueprint}
        documents={options.documents}
        pending={mutation.isPending}
        publish={publish}
      />
    </>
  )
}
